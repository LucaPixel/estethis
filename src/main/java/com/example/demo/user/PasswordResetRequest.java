package com.example.demo.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record PasswordResetRequest(
        @Email(message = "A valid email is required.") @NotBlank(message = "Email is required.") String email
) {
}
