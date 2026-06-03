package com.example.demo.chat;

import com.example.demo.user.SessionUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.io.IOException;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:chat-persistence-tests;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class ChatPersistenceTests {

    @Autowired
    private ChatService chatService;

    @Autowired
    private ChatDocumentRepository chatDocumentRepository;

    @BeforeEach
    void clearChatStore() throws IOException {
        chatDocumentRepository.clearForTests();
    }

    @Test
    void persistsChatMessagesInDocumentStoreAndReturnsLatestInOrder() {
        SessionUser user = new SessionUser("user-1", "User One", "user@example.com", Set.of("USER"), Set.of("CHAT_USE"));

        chatService.send(user, new ChatMessageRequest("First message"));
        chatService.send(user, new ChatMessageRequest("Second message"));

        assertEquals(2, chatDocumentRepository.count());
        assertEquals("First message", chatService.latest(10).get(0).content());
        assertEquals("Second message", chatService.latest(10).get(1).content());
    }
}
