package com.example.demo.user;

import jakarta.validation.constraints.NotBlank;

public record SignInVerificationRequest(
        @NotBlank(message = "Challenge token is required.") String challengeToken,
        @NotBlank(message = "Verification code is required.") String verificationCode,
        @NotBlank(message = "Security answer is required.") String securityAnswer
) {
}
