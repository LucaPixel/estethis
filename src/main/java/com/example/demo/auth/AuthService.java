package com.example.demo.auth;

import com.example.demo.event.EventService;
import com.example.demo.user.AuthResponse;
import com.example.demo.user.PasswordResetRequest;
import com.example.demo.user.PasswordResetResponse;
import com.example.demo.user.PasswordUpdateRequest;
import com.example.demo.user.Permission;
import com.example.demo.user.PermissionRepository;
import com.example.demo.user.Role;
import com.example.demo.user.RoleRepository;
import com.example.demo.user.SessionUser;
import com.example.demo.user.SignInRequest;
import com.example.demo.user.SignInChallengeResponse;
import com.example.demo.user.SignInVerificationRequest;
import com.example.demo.user.SignUpRequest;
import com.example.demo.user.User;
import com.example.demo.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private static final String ADMIN_ROLE = "ADMIN";
    private static final String USER_ROLE = "USER";

    private final Map<String, AuthSession> sessions = new ConcurrentHashMap<>();
    private final Map<String, PasswordResetSession> resetSessions = new ConcurrentHashMap<>();
    private final Map<String, LoginChallenge> loginChallenges = new ConcurrentHashMap<>();
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final EventService eventService;
    private final AuthTokens authTokens;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(12);
    private final Duration tokenLifetime;
    private final Duration idleTimeout;
    private final Duration resetTokenLifetime;
    private final Duration loginChallengeLifetime = Duration.ofMinutes(5);

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PermissionRepository permissionRepository,
            EventService eventService,
            AuthTokens authTokens,
            @Value("${app.auth.token-lifetime-minutes:120}") long tokenLifetimeMinutes,
            @Value("${app.auth.idle-timeout-minutes:30}") long idleTimeoutMinutes,
            @Value("${app.auth.reset-token-lifetime-minutes:15}") long resetTokenLifetimeMinutes
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.permissionRepository = permissionRepository;
        this.eventService = eventService;
        this.authTokens = authTokens;
        this.tokenLifetime = Duration.ofMinutes(tokenLifetimeMinutes);
        this.idleTimeout = Duration.ofMinutes(idleTimeoutMinutes);
        this.resetTokenLifetime = Duration.ofMinutes(resetTokenLifetimeMinutes);
        seedSecurityData();
        seedDemoUser();
    }

    @Transactional
    public AuthResponse signUp(SignUpRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered.");
        }

        User user = new User(
                UUID.randomUUID().toString(),
                request.username().trim(),
                normalizedEmail,
                passwordEncoder.encode(request.password()),
                "What is your recovery word?",
                passwordEncoder.encode(normalizeSecurityAnswer(request.securityAnswer()))
        );
        user.addRole(roleRepository.findByName(USER_ROLE).orElseThrow());
        User savedUser = userRepository.save(user);
        eventService.initializeUser(savedUser.id(), false);
        return createSession(savedUser);
    }

    public SignInChallengeResponse signIn(SignInRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));
        if (!passwordMatches(user, request.password())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        String challengeToken = UUID.randomUUID().toString();
        String verificationCode = "%06d".formatted(Math.abs(UUID.randomUUID().hashCode()) % 1_000_000);
        loginChallenges.put(challengeToken, new LoginChallenge(
                user.id(),
                verificationCode,
                Instant.now().plus(loginChallengeLifetime)
        ));
        return new SignInChallengeResponse(
                challengeToken,
                verificationCode,
                securityQuestion(user),
                (int) loginChallengeLifetime.toSeconds()
        );
    }

    public AuthResponse verifySignIn(SignInVerificationRequest request) {
        LoginChallenge challenge = loginChallenges.remove(request.challengeToken());
        if (challenge == null || !challenge.expiresAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired login challenge.");
        }
        if (!challenge.verificationCode().equals(request.verificationCode().trim())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid verification code.");
        }

        User user = userRepository.findById(challenge.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired login challenge."));
        if (!securityAnswerMatches(user, request.securityAnswer())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid security answer.");
        }
        return createSession(user);
    }

    public void signOut(String token) {
        AuthTokens.TokenClaims claims = verifyToken(token);
        sessions.remove(claims.sessionId());
    }

    public SessionUser requireUser(String token) {
        AuthTokens.TokenClaims claims = verifyToken(token);
        AuthSession session = sessions.get(claims.sessionId());
        Instant now = Instant.now();
        if (session == null || !session.userId().equals(claims.userId())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid authentication token.");
        }
        if (!session.expiresAt().isAfter(now) || session.lastSeenAt().plus(idleTimeout).isBefore(now)) {
            sessions.remove(claims.sessionId());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expired due to inactivity.");
        }
        sessions.put(claims.sessionId(), session.touch(now));

        return userRepository.findById(claims.userId())
                .map(this::toSessionUser)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User session is no longer valid."));
    }

    public SessionUser requirePermission(String token, String permission) {
        SessionUser user = requireUser(token);
        if (!user.permissions().contains(permission)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Missing permission: " + permission);
        }
        return user;
    }

    public PasswordResetResponse requestPasswordReset(PasswordResetRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        return userRepository.findByEmail(normalizedEmail)
                .map(user -> {
                    String resetToken = UUID.randomUUID().toString();
                    resetSessions.put(resetToken, new PasswordResetSession(user.id(), Instant.now().plus(resetTokenLifetime)));
                    return new PasswordResetResponse(resetToken);
                })
                .orElseGet(() -> new PasswordResetResponse(""));
    }

    @Transactional
    public void resetPassword(PasswordUpdateRequest request) {
        PasswordResetSession resetSession = resetSessions.remove(request.resetToken());
        if (resetSession == null || !resetSession.expiresAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired reset token.");
        }
        User user = userRepository.findById(resetSession.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired reset token."));
        user.changePassword(passwordEncoder.encode(request.newPassword()));
        sessions.entrySet().removeIf(entry -> entry.getValue().userId().equals(user.id()));
    }

    private AuthResponse createSession(User user) {
        Instant expiresAt = Instant.now().plus(tokenLifetime);
        AuthTokens.IssuedToken issuedToken = authTokens.issue(user.id(), expiresAt);
        sessions.put(issuedToken.sessionId(), new AuthSession(user.id(), issuedToken.expiresAt(), Instant.now()));
        return new AuthResponse(issuedToken.token(), toSessionUser(user));
    }

    private AuthTokens.TokenClaims verifyToken(String token) {
        try {
            return authTokens.verify(token);
        } catch (AuthTokens.InvalidTokenException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid authentication token.");
        }
    }

    private boolean passwordMatches(User user, String rawPassword) {
        String storedPassword = user.password();
        if (storedPassword != null && storedPassword.startsWith("$2")) {
            return passwordEncoder.matches(rawPassword, storedPassword);
        }
        if (storedPassword != null && storedPassword.equals(rawPassword)) {
            user.changePassword(passwordEncoder.encode(rawPassword));
            userRepository.save(user);
            return true;
        }
        return false;
    }

    private boolean securityAnswerMatches(User user, String rawAnswer) {
        String storedHash = user.securityAnswerHash();
        String normalizedAnswer = normalizeSecurityAnswer(rawAnswer);
        if (storedHash == null || storedHash.isBlank()) {
            return "calendar".equals(normalizedAnswer);
        }
        return passwordEncoder.matches(normalizedAnswer, storedHash);
    }

    private String normalizeSecurityAnswer(String securityAnswer) {
        if (securityAnswer == null || securityAnswer.isBlank()) {
            return "calendar";
        }
        return securityAnswer.trim().toLowerCase();
    }

    private String securityQuestion(User user) {
        return user.securityQuestion() == null || user.securityQuestion().isBlank()
                ? "What is your recovery word?"
                : user.securityQuestion();
    }

    private SessionUser toSessionUser(User user) {
        Set<String> roles = user.roles().stream()
                .map(Role::name)
                .collect(Collectors.toCollection(java.util.LinkedHashSet::new));
        Set<String> permissions = user.roles().stream()
                .flatMap(role -> role.permissions().stream())
                .map(Permission::name)
                .collect(Collectors.toCollection(java.util.LinkedHashSet::new));
        return new SessionUser(user.id(), user.username(), user.email(), roles, permissions);
    }

    @Transactional
    private void seedSecurityData() {
        Permission readEvents = permissionRepository.save(new Permission("perm-events-read", "EVENTS_READ", "Read calendar events"));
        Permission writeEvents = permissionRepository.save(new Permission("perm-events-write", "EVENTS_WRITE", "Create, update and delete calendar events"));
        Permission viewStats = permissionRepository.save(new Permission("perm-stats-read", "STATISTICS_READ", "View statistics"));
        Permission chat = permissionRepository.save(new Permission("perm-chat", "CHAT_USE", "Use real-time chat"));
        Permission manageUsers = permissionRepository.save(new Permission("perm-users-manage", "USERS_MANAGE", "Manage users and roles"));

        Role userRole = roleRepository.findByName(USER_ROLE).orElse(new Role("role-user", USER_ROLE, "Restricted normal user"));
        userRole.addPermission(readEvents);
        userRole.addPermission(writeEvents);
        userRole.addPermission(viewStats);
        userRole.addPermission(chat);
        roleRepository.save(userRole);

        Role adminRole = roleRepository.findByName(ADMIN_ROLE).orElse(new Role("role-admin", ADMIN_ROLE, "Administrator with full permissions"));
        adminRole.addPermission(readEvents);
        adminRole.addPermission(writeEvents);
        adminRole.addPermission(viewStats);
        adminRole.addPermission(chat);
        adminRole.addPermission(manageUsers);
        roleRepository.save(adminRole);
    }

    @Transactional
    private void seedDemoUser() {
        if (userRepository.existsByEmail("demo@mycalendar.app")) {
            eventService.initializeUser("demo-user", true);
            return;
        }
        User demoUser = new User(
                "demo-user",
                "Demo User",
                "demo@mycalendar.app",
                passwordEncoder.encode("password123"),
                "What is your recovery word?",
                passwordEncoder.encode("calendar")
        );
        demoUser.addRole(roleRepository.findByName(ADMIN_ROLE).orElseThrow());
        userRepository.save(demoUser);
        eventService.initializeUser(demoUser.id(), true);
    }

    private record PasswordResetSession(String userId, Instant expiresAt) {
    }

    private record LoginChallenge(String userId, String verificationCode, Instant expiresAt) {
    }
}
