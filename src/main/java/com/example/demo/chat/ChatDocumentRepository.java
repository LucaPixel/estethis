package com.example.demo.chat;

import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Repository;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

@Repository
public class ChatDocumentRepository {

    private final Path databaseFile = Path.of("build", "data", "chat-documents.jsonl");
    private final CopyOnWriteArrayList<ChatMessage> messages = new CopyOnWriteArrayList<>();

    @PostConstruct
    void load() throws IOException {
        Files.createDirectories(databaseFile.getParent());
        if (!Files.exists(databaseFile)) {
            Files.createFile(databaseFile);
            return;
        }
        for (String line : Files.readAllLines(databaseFile)) {
            if (!line.isBlank()) {
                messages.add(ChatJson.messageFromJson(line));
            }
        }
    }

    public synchronized ChatMessage save(ChatMessage message) {
        messages.add(message);
        try {
            Files.writeString(
                    databaseFile,
                    ChatJson.messageToJson(message) + System.lineSeparator(),
                    StandardOpenOption.CREATE,
                    StandardOpenOption.APPEND
            );
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to persist chat message.", exception);
        }
        return message;
    }

    public List<ChatMessage> findLatest(int limit) {
        return messages.stream()
                .sorted(Comparator.comparing(ChatMessage::sentAt).reversed())
                .limit(limit)
                .sorted(Comparator.comparing(ChatMessage::sentAt))
                .toList();
    }

    public long count() {
        return messages.size();
    }

    public void clearForTests() throws IOException {
        messages.clear();
        Files.createDirectories(databaseFile.getParent());
        Files.writeString(databaseFile, "");
    }
}
