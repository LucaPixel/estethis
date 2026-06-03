package com.example.demo.config;

import com.example.demo.chat.ChatSocketHandler;
import com.example.demo.event.EventSocketHandler;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final EventSocketHandler eventSocketHandler;
    private final ChatSocketHandler chatSocketHandler;

    public WebSocketConfig(EventSocketHandler eventSocketHandler, ChatSocketHandler chatSocketHandler) {
        this.eventSocketHandler = eventSocketHandler;
        this.chatSocketHandler = chatSocketHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(eventSocketHandler, "/ws/events")
                .setAllowedOriginPatterns("*");
        registry.addHandler(chatSocketHandler, "/ws/chat")
                .setAllowedOriginPatterns("*");
    }
}
