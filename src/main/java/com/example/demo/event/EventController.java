package com.example.demo.event;

import com.example.demo.auth.AuthService;
import com.example.demo.user.SessionUser;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static com.example.demo.auth.AuthSupport.extractBearerToken;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventService eventService;
    private final AuthService authService;

    public EventController(EventService eventService, AuthService authService) {
        this.eventService = eventService;
        this.authService = authService;
    }

    @GetMapping
    public List<Event> getEvents(
            @RequestHeader("Authorization") String authorizationHeader,
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) Boolean attended
    ) {
        SessionUser user = authService.requirePermission(extractBearerToken(authorizationHeader), "EVENTS_READ");
        return eventService.filterEvents(user.id(), title, fromDate, toDate, attended);
    }

    @GetMapping("/page")
    public EventPageResponse getEventsPage(
            @RequestHeader("Authorization") String authorizationHeader,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        SessionUser user = authService.requirePermission(extractBearerToken(authorizationHeader), "EVENTS_READ");
        return eventService.getEventsPage(user.id(), page, size);
    }

    @PostMapping
    public Event createEvent(
            @RequestHeader("Authorization") String authorizationHeader,
            @Valid @RequestBody EventRequest request
    ) {
        SessionUser user = authService.requirePermission(extractBearerToken(authorizationHeader), "EVENTS_WRITE");
        return eventService.createEvent(user.id(), request);
    }

    @PutMapping("/{eventId}")
    public Event updateEvent(
            @RequestHeader("Authorization") String authorizationHeader,
            @PathVariable String eventId,
            @Valid @RequestBody EventRequest request
    ) {
        SessionUser user = authService.requirePermission(extractBearerToken(authorizationHeader), "EVENTS_WRITE");
        return eventService.updateEvent(user.id(), eventId, request);
    }

    @DeleteMapping("/{eventId}")
    public void deleteEvent(
            @RequestHeader("Authorization") String authorizationHeader,
            @PathVariable String eventId
    ) {
        SessionUser user = authService.requirePermission(extractBearerToken(authorizationHeader), "EVENTS_WRITE");
        eventService.deleteEvent(user.id(), eventId);
    }
}
