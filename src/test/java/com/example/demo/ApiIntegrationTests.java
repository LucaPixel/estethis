package com.example.demo;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
                "server.ssl.enabled=false",
                "spring.datasource.url=jdbc:h2:mem:api-integration-tests;DB_CLOSE_DELAY=-1",
                "spring.jpa.hibernate.ddl-auto=create-drop"
        }
)
class ApiIntegrationTests {

    private static final Pattern TOKEN_PATTERN = Pattern.compile("\"token\":\"([^\"]+)\"");
    private static final Pattern ID_PATTERN = Pattern.compile("\"id\":\"([^\"]+)\"");
    private static final Pattern CHALLENGE_PATTERN = Pattern.compile("\"challengeToken\":\"([^\"]+)\"");
    private static final Pattern CODE_PATTERN = Pattern.compile("\"verificationCode\":\"([^\"]+)\"");

    @LocalServerPort
    private int port;

    private final HttpClient client = HttpClient.newHttpClient();

    @Test
    void signInAndFetchSeededEventsAndStatistics() throws IOException, InterruptedException {
        String token = signInWithThreeWayChallenge("demo@mycalendar.app", "password123", "calendar");
        assertTrue(token.contains("."));

        HttpResponse<String> eventsResponse = get("/api/events", token);
        assertEquals(200, eventsResponse.statusCode());
        assertTrue(eventsResponse.body().contains("\"title\":\"Sprint Planning\""));

        HttpResponse<String> statisticsResponse = get("/api/statistics", token);
        assertEquals(200, statisticsResponse.statusCode());
        assertTrue(statisticsResponse.body().contains("\"totalEvents\":6"));
    }

    @Test
    void logoutInvalidatesBearerToken() throws IOException, InterruptedException {
        String token = signUpFreshUser();

        HttpResponse<String> logoutResponse = post("/api/auth/logout", "", token);
        assertEquals(200, logoutResponse.statusCode());

        HttpResponse<String> eventsResponse = get("/api/events", token);
        assertEquals(401, eventsResponse.statusCode());
    }

    @Test
    void passwordRecoveryReplacesPasswordAndInvalidatesSessions() throws IOException, InterruptedException {
        String unique = UUID.randomUUID().toString().replace("-", "");
        String email = "recover-" + unique + "@example.com";
        HttpResponse<String> signUpResponse = post("/api/auth/signup", """
                {
                  "username": "Recover User",
                  "email": "%s",
                  "password": "password123"
                }
                """.formatted(email), null);
        assertEquals(200, signUpResponse.statusCode());
        String oldToken = extract(TOKEN_PATTERN, signUpResponse.body());

        HttpResponse<String> forgotResponse = post("/api/auth/password/forgot", """
                {
                  "email": "%s"
                }
                """.formatted(email), null);
        assertEquals(200, forgotResponse.statusCode());
        String resetToken = extract(Pattern.compile("\"resetToken\":\"([^\"]+)\""), forgotResponse.body());

        HttpResponse<String> resetResponse = post("/api/auth/password/reset", """
                {
                  "resetToken": "%s",
                  "newPassword": "newpass123"
                }
                """.formatted(resetToken), null);
        assertEquals(200, resetResponse.statusCode());
        assertEquals(401, get("/api/events", oldToken).statusCode());

        HttpResponse<String> oldPasswordResponse = post("/api/auth/signin", """
                {
                  "email": "%s",
                  "password": "password123"
                }
                """.formatted(email), null);
        assertEquals(401, oldPasswordResponse.statusCode());

        String newToken = signInWithThreeWayChallenge(email, "newpass123", "calendar");
        assertTrue(newToken.contains("."));
    }

    @Test
    void threeWayAuthenticationRequiresPasswordCodeAndSecurityAnswer() throws IOException, InterruptedException {
        HttpResponse<String> challengeResponse = post("/api/auth/signin", """
                {
                  "email": "demo@mycalendar.app",
                  "password": "password123"
                }
                """, null);
        assertEquals(200, challengeResponse.statusCode());

        String challengeToken = extract(CHALLENGE_PATTERN, challengeResponse.body());
        String verificationCode = extract(CODE_PATTERN, challengeResponse.body());

        HttpResponse<String> badAnswerResponse = post("/api/auth/signin/verify", """
                {
                  "challengeToken": "%s",
                  "verificationCode": "%s",
                  "securityAnswer": "wrong"
                }
                """.formatted(challengeToken, verificationCode), null);
        assertEquals(401, badAnswerResponse.statusCode());

        HttpResponse<String> secondChallengeResponse = post("/api/auth/signin", """
                {
                  "email": "demo@mycalendar.app",
                  "password": "password123"
                }
                """, null);
        String secondChallengeToken = extract(CHALLENGE_PATTERN, secondChallengeResponse.body());
        String secondVerificationCode = extract(CODE_PATTERN, secondChallengeResponse.body());

        HttpResponse<String> verifiedResponse = post("/api/auth/signin/verify", """
                {
                  "challengeToken": "%s",
                  "verificationCode": "%s",
                  "securityAnswer": "calendar"
                }
                """.formatted(secondChallengeToken, secondVerificationCode), null);
        assertEquals(200, verifiedResponse.statusCode());
        assertTrue(extract(TOKEN_PATTERN, verifiedResponse.body()).contains("."));
    }

    @Test
    void tokensExposeDifferentRolePermissionSchemes() throws IOException, InterruptedException {
        String adminToken = signInWithThreeWayChallenge("demo@mycalendar.app", "password123", "calendar");
        HttpResponse<String> adminMe = get("/api/auth/me", adminToken);
        assertEquals(200, adminMe.statusCode());
        assertTrue(adminMe.body().contains("\"ADMIN\""));
        assertTrue(adminMe.body().contains("\"USERS_MANAGE\""));

        String userToken = signUpFreshUser();
        HttpResponse<String> userMe = get("/api/auth/me", userToken);
        assertEquals(200, userMe.statusCode());
        assertTrue(userMe.body().contains("\"USER\""));
        assertTrue(!userMe.body().contains("\"USERS_MANAGE\""));
    }

    @Test
    void createUpdateDeleteEventCrudFlow() throws IOException, InterruptedException {
        String token = signUpFreshUser();

        HttpResponse<String> createResponse = post("/api/events", validEventJson("Architecture Review"), token);
        assertEquals(200, createResponse.statusCode());
        assertTrue(createResponse.body().contains("\"title\":\"Architecture Review\""));
        String eventId = extract(ID_PATTERN, createResponse.body());

        HttpResponse<String> listResponse = get("/api/events", token);
        assertEquals(200, listResponse.statusCode());
        assertTrue(listResponse.body().contains(eventId));

        HttpResponse<String> updateResponse = put("/api/events/" + eventId, validEventJson("Updated Review"), token);
        assertEquals(200, updateResponse.statusCode());
        assertTrue(updateResponse.body().contains("\"title\":\"Updated Review\""));

        HttpResponse<String> deleteResponse = delete("/api/events/" + eventId, token);
        assertEquals(200, deleteResponse.statusCode());

        HttpResponse<String> afterDeleteResponse = get("/api/events", token);
        assertEquals(200, afterDeleteResponse.statusCode());
        assertTrue(!afterDeleteResponse.body().contains(eventId));
    }

    @Test
    void rejectsInvalidEventPayloads() throws IOException, InterruptedException {
        String token = signUpFreshUser();

        HttpResponse<String> blankTitleResponse = post("/api/events", """
                {
                  "title": "",
                  "date": "2026-05-10",
                  "time": "09:30",
                  "description": "Invalid",
                  "color": "#4F7DF3"
                }
                """, token);
        assertEquals(400, blankTitleResponse.statusCode());
        assertTrue(blankTitleResponse.body().contains("Title is required."));

        HttpResponse<String> invalidDateResponse = post("/api/events", """
                {
                  "title": "Bad Date",
                  "date": "2026-02-30",
                  "time": "09:30",
                  "description": "Invalid",
                  "color": "#4F7DF3"
                }
                """, token);
        assertEquals(400, invalidDateResponse.statusCode());
        assertTrue(invalidDateResponse.body().contains("Date must be a real calendar date."));

        HttpResponse<String> invalidTimeResponse = post("/api/events", """
                {
                  "title": "Bad Time",
                  "date": "2026-05-10",
                  "time": "29:99",
                  "description": "Invalid",
                  "color": "#4F7DF3"
                }
                """, token);
        assertEquals(400, invalidTimeResponse.statusCode());
        assertTrue(invalidTimeResponse.body().contains("Time must use HH:mm 24-hour format."));
    }

    @Test
    void paginatesEventsOnServer() throws IOException, InterruptedException {
        String token = signUpFreshUser();
        post("/api/events", validEventJson("First"), token);
        post("/api/events", validEventJson("Second"), token);
        post("/api/events", validEventJson("Third"), token);

        HttpResponse<String> pageResponse = get("/api/events/page?page=1&size=2", token);

        assertEquals(200, pageResponse.statusCode());
        assertTrue(pageResponse.body().contains("\"page\":1"));
        assertTrue(pageResponse.body().contains("\"size\":2"));
        assertTrue(pageResponse.body().contains("\"totalItems\":3"));
        assertTrue(pageResponse.body().contains("\"hasPrevious\":true"));
    }

    @Test
    void rejectsInvalidPaginationAndGeneratorSettings() throws IOException, InterruptedException {
        String token = signUpFreshUser();

        HttpResponse<String> invalidPageResponse = get("/api/events/page?page=-1&size=10", token);
        assertEquals(400, invalidPageResponse.statusCode());
        assertTrue(invalidPageResponse.body().contains("Page must be greater than or equal to 0."));

        HttpResponse<String> invalidGeneratorResponse = post("/api/events/generator/start", """
                {
                  "batchSize": 11,
                  "intervalMs": 500
                }
                """, token);
        assertEquals(400, invalidGeneratorResponse.statusCode());
        assertTrue(
                invalidGeneratorResponse.body().contains("Batch size must be at most 10.")
                        || invalidGeneratorResponse.body().contains("Interval must be at least 1000 milliseconds.")
        );
    }

    @Test
    void startsAndStopsGenerator() throws IOException, InterruptedException {
        String token = signUpFreshUser();

        HttpResponse<String> startResponse = post("/api/events/generator/start", """
                {
                  "batchSize": 1,
                  "intervalMs": 1000
                }
                """, token);
        assertEquals(200, startResponse.statusCode());
        assertTrue(startResponse.body().contains("\"running\":true"));

        HttpResponse<String> stopResponse = post("/api/events/generator/stop", "", token);
        assertEquals(200, stopResponse.statusCode());
        assertTrue(stopResponse.body().contains("\"running\":false"));
    }

    private String signUpFreshUser() throws IOException, InterruptedException {
        String unique = UUID.randomUUID().toString().replace("-", "");
        HttpResponse<String> response = post("/api/auth/signup", """
                {
                  "username": "Test User",
                  "email": "user-%s@example.com",
                  "password": "password123"
                }
                """.formatted(unique), null);
        assertEquals(200, response.statusCode());
        return extract(TOKEN_PATTERN, response.body());
    }

    private String signInWithThreeWayChallenge(String email, String password, String securityAnswer) throws IOException, InterruptedException {
        HttpResponse<String> challengeResponse = post("/api/auth/signin", """
                {
                  "email": "%s",
                  "password": "%s"
                }
                """.formatted(email, password), null);
        assertEquals(200, challengeResponse.statusCode());
        String challengeToken = extract(CHALLENGE_PATTERN, challengeResponse.body());
        String verificationCode = extract(CODE_PATTERN, challengeResponse.body());

        HttpResponse<String> verifyResponse = post("/api/auth/signin/verify", """
                {
                  "challengeToken": "%s",
                  "verificationCode": "%s",
                  "securityAnswer": "%s"
                }
                """.formatted(challengeToken, verificationCode, securityAnswer), null);
        assertEquals(200, verifyResponse.statusCode());
        return extract(TOKEN_PATTERN, verifyResponse.body());
    }

    private String validEventJson(String title) {
        return """
                {
                  "title": "%s",
                  "date": "2026-05-10",
                  "time": "09:30",
                  "description": "Planning session",
                  "color": "#4F7DF3"
                }
                """.formatted(title);
    }

    private HttpResponse<String> get(String path, String token) throws IOException, InterruptedException {
        return client.send(request(path, token).GET().build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(String path, String body, String token) throws IOException, InterruptedException {
        return client.send(request(path, token).POST(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> put(String path, String body, String token) throws IOException, InterruptedException {
        return client.send(request(path, token).PUT(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> delete(String path, String token) throws IOException, InterruptedException {
        return client.send(request(path, token).DELETE().build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpRequest.Builder request(String path, String token) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json");
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        return builder;
    }

    private String extract(Pattern pattern, String body) {
        var matcher = pattern.matcher(body);
        assertTrue(matcher.find(), "Expected pattern in response body: " + body);
        return matcher.group(1);
    }
}
