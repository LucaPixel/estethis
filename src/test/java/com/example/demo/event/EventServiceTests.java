package com.example.demo.event;

import com.example.demo.user.User;
import com.example.demo.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:event-service-tests;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class EventServiceTests {

    @Autowired
    private EventService eventService;

    @Autowired
    private UserRepository userRepository;

    @Test
    void createsAndSortsEventsInDatabase() {
        String userId = createUser();
        Event later = eventService.createEvent(userId, request("Later", "2026-05-12", "10:00"));
        Event earlier = eventService.createEvent(userId, request("Earlier", "2026-05-10", "09:00"));

        List<Event> events = eventService.getEvents(userId);

        assertEquals(2, events.size());
        assertEquals(earlier.id(), events.get(0).id());
        assertEquals(later.id(), events.get(1).id());
    }

    @Test
    void updatesAndDeletesEvents() {
        String userId = createUser();
        Event created = eventService.createEvent(userId, request("Initial", "2026-05-10", "09:00"));

        Event updated = eventService.updateEvent(userId, created.id(), request("Updated", "2026-05-11", "10:30"));
        assertEquals("Updated", updated.title());
        assertEquals("2026-05-11", updated.date());

        eventService.deleteEvent(userId, created.id());
        assertTrue(eventService.getEvents(userId).isEmpty());
    }

    @Test
    void filtersEventsByTitleDateRangeAndAttendance() {
        String userId = createUser();
        eventService.createEvent(userId, new EventRequest("Planning", "2026-05-10", "09:00", "Description", "#4F7DF3", true));
        eventService.createEvent(userId, new EventRequest("Retrospective", "2026-05-20", "11:00", "Description", "#4F7DF3", false));
        eventService.createEvent(userId, new EventRequest("Planning Follow-up", "2026-06-01", "12:00", "Description", "#4F7DF3", true));

        List<Event> filtered = eventService.filterEvents(userId, "planning", "2026-05-01", "2026-05-31", true);

        assertEquals(1, filtered.size());
        assertEquals("Planning", filtered.get(0).title());
    }

    @Test
    void paginatesSortedEvents() {
        String userId = createUser();
        eventService.createEvent(userId, request("One", "2026-05-10", "09:00"));
        eventService.createEvent(userId, request("Two", "2026-05-11", "09:00"));
        eventService.createEvent(userId, request("Three", "2026-05-12", "09:00"));

        EventPageResponse response = eventService.getEventsPage(userId, 1, 2);

        assertEquals(1, response.items().size());
        assertEquals(3, response.totalItems());
        assertEquals(2, response.totalPages());
        assertTrue(response.hasPrevious());
    }

    @Test
    void rejectsImpossibleDatesAndMissingEvents() {
        String userId = createUser();
        assertThrows(ResponseStatusException.class,
                () -> eventService.createEvent(userId, request("Bad", "2026-02-30", "09:00")));

        assertThrows(ResponseStatusException.class,
                () -> eventService.updateEvent(userId, "missing", request("Bad", "2026-05-10", "09:00")));

        assertThrows(ResponseStatusException.class,
                () -> eventService.deleteEvent(userId, "missing"));
    }

    private String createUser() {
        String id = UUID.randomUUID().toString();
        userRepository.save(new User(id, "Test User", id + "@example.com", "password123"));
        return id;
    }

    private EventRequest request(String title, String date, String time) {
        return new EventRequest(title, date, time, "Description", "#4F7DF3", null);
    }
}
