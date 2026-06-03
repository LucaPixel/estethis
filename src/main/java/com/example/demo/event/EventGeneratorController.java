package com.example.demo.event;

import com.example.demo.auth.AuthService;
import com.example.demo.user.SessionUser;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static com.example.demo.auth.AuthSupport.extractBearerToken;

@RestController
@RequestMapping("/api/events/generator")
public class EventGeneratorController {

    private final EventGeneratorService eventGeneratorService;
    private final AuthService authService;

    public EventGeneratorController(EventGeneratorService eventGeneratorService, AuthService authService) {
        this.eventGeneratorService = eventGeneratorService;
        this.authService = authService;
    }

    @PostMapping("/start")
    public EventGeneratorStatusResponse startGenerator(
            @RequestHeader("Authorization") String authorizationHeader,
            @Valid @RequestBody(required = false) EventGeneratorRequest request
    ) {
        SessionUser user = authService.requirePermission(extractBearerToken(authorizationHeader), "EVENTS_WRITE");
        return eventGeneratorService.start(user.id(), request);
    }

    @PostMapping("/generate")
    public List<Event> generateEvents(
            @RequestHeader("Authorization") String authorizationHeader,
            @Valid @RequestBody(required = false) EventGeneratorRequest request
    ) {
        SessionUser user = authService.requirePermission(extractBearerToken(authorizationHeader), "EVENTS_WRITE");
        return eventGeneratorService.generate(user.id(), request);
    }

    @PostMapping("/stop")
    public EventGeneratorStatusResponse stopGenerator(
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        SessionUser user = authService.requirePermission(extractBearerToken(authorizationHeader), "EVENTS_WRITE");
        return eventGeneratorService.stop(user.id());
    }
}
