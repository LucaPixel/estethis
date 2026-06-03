package com.example.demo.chat;

import java.time.Instant;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class ChatJson {

    private static final Pattern CONTENT_PATTERN = Pattern.compile("\"content\"\\s*:\\s*\"((?:\\\\.|[^\"])*)\"");
    private static final Pattern MESSAGE_PATTERN = Pattern.compile(
            "\\{\"id\":\"((?:\\\\.|[^\"])*)\",\"userId\":\"((?:\\\\.|[^\"])*)\",\"username\":\"((?:\\\\.|[^\"])*)\",\"content\":\"((?:\\\\.|[^\"])*)\",\"sentAt\":\"((?:\\\\.|[^\"])*)\"}"
    );

    private ChatJson() {
    }

    static ChatMessageRequest requestFromJson(String json) {
        Matcher matcher = CONTENT_PATTERN.matcher(json);
        if (!matcher.find()) {
            return new ChatMessageRequest("");
        }
        return new ChatMessageRequest(unescape(matcher.group(1)));
    }

    static String messageToJson(ChatMessage message) {
        return "{\"id\":\"" + escape(message.id())
                + "\",\"userId\":\"" + escape(message.userId())
                + "\",\"username\":\"" + escape(message.username())
                + "\",\"content\":\"" + escape(message.content())
                + "\",\"sentAt\":\"" + escape(message.sentAt().toString())
                + "\"}";
    }

    static ChatMessage messageFromJson(String json) {
        Matcher matcher = MESSAGE_PATTERN.matcher(json);
        if (!matcher.matches()) {
            throw new IllegalArgumentException("Invalid chat message document.");
        }
        return new ChatMessage(
                unescape(matcher.group(1)),
                unescape(matcher.group(2)),
                unescape(matcher.group(3)),
                unescape(matcher.group(4)),
                Instant.parse(unescape(matcher.group(5)))
        );
    }

    private static String escape(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private static String unescape(String value) {
        StringBuilder result = new StringBuilder();
        boolean escaping = false;
        for (int i = 0; i < value.length(); i++) {
            char character = value.charAt(i);
            if (escaping) {
                result.append(character);
                escaping = false;
            } else if (character == '\\') {
                escaping = true;
            } else {
                result.append(character);
            }
        }
        return result.toString();
    }
}
