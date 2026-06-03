package com.example.demo.user;

public record AuthResponse(String token, SessionUser user) {
}
