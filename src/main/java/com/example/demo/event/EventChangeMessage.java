package com.example.demo.event;

public record EventChangeMessage(
        String type,
        String reason,
        int batchSize,
        int totalEvents
) {
}
