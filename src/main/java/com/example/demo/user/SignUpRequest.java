package com.example.demo.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignUpRequest(
        @NotBlank(message = "Username is required.") String username,
        @Email(message = "A valid email is required.") @NotBlank(message = "Email is required.") String email,
        @NotBlank(message = "Password is required.")
        @Size(min = 6, message = "Password must be at least 6 characters.")
        String password,
        @Size(max = 120, message = "Security answer must be at most 120 characters.")
        String securityAnswer
) {
    public SignUpRequest(String username, String email, String password) {
        this(username, email, password, null);
    }
}
