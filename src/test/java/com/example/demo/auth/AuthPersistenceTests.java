package com.example.demo.auth;

import com.example.demo.user.AuthResponse;
import com.example.demo.user.RoleRepository;
import com.example.demo.user.SignInRequest;
import com.example.demo.user.SignInChallengeResponse;
import com.example.demo.user.SignInVerificationRequest;
import com.example.demo.user.SignUpRequest;
import com.example.demo.user.User;
import com.example.demo.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:auth-persistence-tests;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "server.ssl.enabled=false"
})
class AuthPersistenceTests {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Test
    void persistsUsersRolesAndPermissionsInRelationalTables() {
        String unique = UUID.randomUUID().toString().replace("-", "");

        AuthResponse response = authService.signUp(new SignUpRequest("Normal User", unique + "@example.com", "password123"));

        User storedUser = userRepository.findById(response.user().id()).orElseThrow();
        assertNotEquals("password123", storedUser.password());
        assertTrue(storedUser.password().startsWith("$2"));
        assertTrue(response.user().roles().contains("USER"));
        assertTrue(response.user().permissions().contains("EVENTS_READ"));
        SignInChallengeResponse challenge = authService.signIn(new SignInRequest(unique + "@example.com", "password123"));
        AuthResponse verified = authService.verifySignIn(new SignInVerificationRequest(
                challenge.challengeToken(),
                challenge.verificationCode(),
                "calendar"
        ));
        assertEquals(response.user().id(), verified.user().id());
        assertTrue(roleRepository.findByName("ADMIN").orElseThrow().permissions().stream()
                .anyMatch(permission -> permission.name().equals("USERS_MANAGE")));
    }
}
