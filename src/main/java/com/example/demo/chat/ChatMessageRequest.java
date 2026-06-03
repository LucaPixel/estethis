package com.example.demo.chat;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatMessageRequest(
        @NotBlank(message = "Message content is required.")
        @Size(max = 500, message = "Message content must be at most 500 characters.")
        String content
) {
}
