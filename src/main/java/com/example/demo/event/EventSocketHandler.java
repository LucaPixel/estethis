package com.example.demo.event;

import com.example.demo.auth.AuthService;
import com.example.demo.user.SessionUser;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;
import org.springframework.web.server.ResponseStatusException;

@Component
public class EventSocketHandler extends TextWebSocketHandler {

    private static final String USER_ID_ATTRIBUTE = "userId";

    private final AuthService authService;
    private final EventChangeNotifier eventChangeNotifier;

    public EventSocketHandler(AuthService authService, EventChangeNotifier eventChangeNotifier) {
        this.authService = authService;
        this.eventChangeNotifier = eventChangeNotifier;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String token = UriComponentsBuilder.fromUri(session.getUri())
                .build()
                .getQueryParams()
                .getFirst("token");

        try {
            SessionUser user = authService.requirePermission(token, "EVENTS_READ");
            session.getAttributes().put(USER_ID_ATTRIBUTE, user.id());
            eventChangeNotifier.register(user.id(), session);
        } catch (ResponseStatusException exception) {
            session.close(CloseStatus.POLICY_VIOLATION);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Object userId = session.getAttributes().get(USER_ID_ATTRIBUTE);
        if (userId instanceof String value) {
            eventChangeNotifier.unregister(value, session);
        }
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        afterConnectionClosed(session, CloseStatus.SERVER_ERROR);
        session.close(CloseStatus.SERVER_ERROR);
    }
}
