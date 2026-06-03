package com.example.demo.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

@Component
public class AuthTokens {

    private static final String HMAC_ALGORITHM = "HmacSHA256";

    private final byte[] secret;

    public AuthTokens(@Value("${app.auth.token-secret:change-this-development-secret}") String secret) {
        if (secret.length() < 32) {
            secret = secret + "-minimum-development-secret-padding";
        }
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
    }

    public IssuedToken issue(String userId, Instant expiresAt) {
        String sessionId = UUID.randomUUID().toString();
        String payload = base64Url(userId + ":" + sessionId + ":" + expiresAt.getEpochSecond());
        String signature = sign(payload);
        return new IssuedToken(payload + "." + signature, sessionId, expiresAt);
    }

    public TokenClaims verify(String token) {
        if (token == null || token.isBlank()) {
            throw new InvalidTokenException();
        }

        String[] parts = token.split("\\.", 2);
        if (parts.length != 2 || !constantTimeEquals(sign(parts[0]), parts[1])) {
            throw new InvalidTokenException();
        }

        String decoded = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
        String[] claims = decoded.split(":", 3);
        if (claims.length != 3) {
            throw new InvalidTokenException();
        }

        long expiresAtEpochSecond;
        try {
            expiresAtEpochSecond = Long.parseLong(claims[2]);
        } catch (NumberFormatException exception) {
            throw new InvalidTokenException();
        }
        Instant expiresAt = Instant.ofEpochSecond(expiresAtEpochSecond);
        if (!expiresAt.isAfter(Instant.now())) {
            throw new InvalidTokenException();
        }

        return new TokenClaims(claims[0], claims[1], expiresAt);
    }

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secret, HMAC_ALGORITHM));
            return base64Url(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to sign authentication token.", exception);
        }
    }

    private String base64Url(String value) {
        return base64Url(value.getBytes(StandardCharsets.UTF_8));
    }

    private String base64Url(byte[] value) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(value);
    }

    private boolean constantTimeEquals(String expected, String actual) {
        return MessageDigestUtil.constantTimeEquals(expected.getBytes(StandardCharsets.UTF_8), actual.getBytes(StandardCharsets.UTF_8));
    }

    public record IssuedToken(String token, String sessionId, Instant expiresAt) {
    }

    public record TokenClaims(String userId, String sessionId, Instant expiresAt) {
    }

    public static class InvalidTokenException extends RuntimeException {
    }
}
