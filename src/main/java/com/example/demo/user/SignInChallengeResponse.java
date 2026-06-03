package com.example.demo.user;

public record SignInChallengeResponse(
        String challengeToken,
        String verificationCode,
        String securityQuestion,
        int expiresInSeconds
) {
}
