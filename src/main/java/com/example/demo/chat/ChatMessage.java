package com.example.demo.chat;

import java.time.Instant;

public record ChatMessage(
        String id,
        String userId,
        String username,
        String content,
        Instant sentAt
) {
}
