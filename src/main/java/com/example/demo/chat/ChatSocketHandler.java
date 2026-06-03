package com.example.demo.chat;

import com.example.demo.auth.AuthService;
import com.example.demo.user.SessionUser;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Set;
import java.util.concurrent.CopyOnWriteArraySet;

@Component
public class ChatSocketHandler extends TextWebSocketHandler {

    private static final String USER_ATTRIBUTE = "user";

    private final AuthService authService;
    private final ChatService chatService;
    private final Validator validator;
    private final Set<WebSocketSession> sessions = new CopyOnWriteArraySet<>();

    public ChatSocketHandler(AuthService authService, ChatService chatService, Validator validator) {
        this.authService = authService;
        this.chatService = chatService;
        this.validator = validator;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String token = UriComponentsBuilder.fromUri(session.getUri())
                .build()
                .getQueryParams()
                .getFirst("token");

        try {
            SessionUser user = authService.requirePermission(token, "CHAT_USE");
            session.getAttributes().put(USER_ATTRIBUTE, user);
            sessions.add(session);
        } catch (ResponseStatusException exception) {
            session.close(CloseStatus.POLICY_VIOLATION);
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage textMessage) throws Exception {
        Object userAttribute = session.getAttributes().get(USER_ATTRIBUTE);
        if (!(userAttribute instanceof SessionUser user)) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        ChatMessageRequest request = ChatJson.requestFromJson(textMessage.getPayload());
        Set<ConstraintViolation<ChatMessageRequest>> violations = validator.validate(request);
        if (!violations.isEmpty()) {
            session.sendMessage(new TextMessage("{\"error\":\"" + violations.iterator().next().getMessage() + "\"}"));
            return;
        }

        ChatMessage savedMessage = chatService.send(user, request);
        TextMessage outbound = new TextMessage(ChatJson.messageToJson(savedMessage));
        for (WebSocketSession connectedSession : sessions) {
            if (connectedSession.isOpen()) {
                connectedSession.sendMessage(outbound);
            }
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessions.remove(session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        sessions.remove(session);
        session.close(CloseStatus.SERVER_ERROR);
    }
}
