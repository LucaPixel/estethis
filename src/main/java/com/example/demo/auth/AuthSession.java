package com.example.demo.auth;

import java.time.Instant;

record AuthSession(String userId, Instant expiresAt, Instant lastSeenAt) {

    AuthSession touch(Instant now) {
        return new AuthSession(userId, expiresAt, now);
    }
}
