package com.example.demo.event;

public record EventGeneratorStatusResponse(
        boolean running,
        int batchSize,
        long intervalMs
) {
}
