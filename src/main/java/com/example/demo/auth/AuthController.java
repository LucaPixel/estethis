package com.example.demo.auth;

import com.example.demo.user.AuthResponse;
import com.example.demo.user.PasswordResetRequest;
import com.example.demo.user.PasswordResetResponse;
import com.example.demo.user.PasswordUpdateRequest;
import com.example.demo.user.SessionUser;
import com.example.demo.user.SignInRequest;
import com.example.demo.user.SignInChallengeResponse;
import com.example.demo.user.SignInVerificationRequest;
import com.example.demo.user.SignUpRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import static com.example.demo.auth.AuthSupport.extractBearerToken;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/signup")
    public AuthResponse signUp(@Valid @RequestBody SignUpRequest request) {
        return authService.signUp(request);
    }

    @PostMapping("/signin")
    public SignInChallengeResponse signIn(@Valid @RequestBody SignInRequest request) {
        return authService.signIn(request);
    }

    @PostMapping("/signin/verify")
    public AuthResponse verifySignIn(@Valid @RequestBody SignInVerificationRequest request) {
        return authService.verifySignIn(request);
    }

    @GetMapping("/me")
    public SessionUser me(@RequestHeader("Authorization") String authorizationHeader) {
        return authService.requireUser(extractBearerToken(authorizationHeader));
    }

    @PostMapping("/logout")
    public void logout(@RequestHeader("Authorization") String authorizationHeader) {
        authService.signOut(extractBearerToken(authorizationHeader));
    }

    @PostMapping("/password/forgot")
    public PasswordResetResponse forgotPassword(@Valid @RequestBody PasswordResetRequest request) {
        return authService.requestPasswordReset(request);
    }

    @PostMapping("/password/reset")
    public void resetPassword(@Valid @RequestBody PasswordUpdateRequest request) {
        authService.resetPassword(request);
    }
}
