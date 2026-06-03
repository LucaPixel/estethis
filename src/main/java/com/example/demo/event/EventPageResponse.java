package com.example.demo.event;

import java.util.List;

public record EventPageResponse(
        List<Event> items,
        int page,
        int size,
        int totalItems,
        int totalPages,
        boolean hasNext,
        boolean hasPrevious
) {
}
