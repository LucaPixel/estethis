package com.example.demo.chat;

import com.example.demo.auth.AuthService;
import com.example.demo.user.SessionUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static com.example.demo.auth.AuthSupport.extractBearerToken;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;
    private final AuthService authService;

    public ChatController(ChatService chatService, AuthService authService) {
        this.chatService = chatService;
        this.authService = authService;
    }

    @GetMapping("/messages")
    public List<ChatMessage> getMessages(
            @RequestHeader("Authorization") String authorizationHeader,
            @RequestParam(defaultValue = "50") int limit
    ) {
        SessionUser ignored = authService.requirePermission(extractBearerToken(authorizationHeader), "CHAT_USE");
        return chatService.latest(limit);
    }
}
