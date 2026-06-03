package com.example.demo.chat;

import com.example.demo.user.SessionUser;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class ChatService {

    private final ChatDocumentRepository chatDocumentRepository;

    public ChatService(ChatDocumentRepository chatDocumentRepository) {
        this.chatDocumentRepository = chatDocumentRepository;
    }

    public ChatMessage send(SessionUser user, ChatMessageRequest request) {
        ChatMessage message = new ChatMessage(
                UUID.randomUUID().toString(),
                user.id(),
                user.username(),
                request.content().trim(),
                Instant.now()
        );
        return chatDocumentRepository.save(message);
    }

    public List<ChatMessage> latest(int limit) {
        int boundedLimit = Math.max(1, Math.min(limit, 100));
        return chatDocumentRepository.findLatest(boundedLimit);
    }
}
