package com.example.demo.event;

import com.example.demo.user.User;
import com.example.demo.user.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class EventService {

    private static final Sort EVENT_SORT = Sort.by("eventDate").ascending().and(Sort.by("eventTime").ascending());

    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final EventChangeNotifier eventChangeNotifier;

    public EventService(EventRepository eventRepository, UserRepository userRepository, EventChangeNotifier eventChangeNotifier) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.eventChangeNotifier = eventChangeNotifier;
    }

    public List<Event> getEvents(String userId) {
        return eventRepository.findByUser_IdOrderByEventDateAscEventTimeAsc(userId);
    }

    public List<Event> filterEvents(String userId, String title, String fromDate, String toDate, Boolean attended) {
        LocalDate from = parseOptionalDate(fromDate, "fromDate");
        LocalDate to = parseOptionalDate(toDate, "toDate");
        Specification<Event> specification = (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(criteriaBuilder.equal(root.get("user").get("id"), userId));
            if (title != null && !title.isBlank()) {
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(root.get("title")), "%" + title.trim().toLowerCase() + "%"));
            }
            if (from != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("eventDate"), from));
            }
            if (to != null) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("eventDate"), to));
            }
            if (attended != null) {
                predicates.add(criteriaBuilder.equal(root.get("attended"), attended));
            }
            query.orderBy(criteriaBuilder.asc(root.get("eventDate")), criteriaBuilder.asc(root.get("eventTime")));
            return criteriaBuilder.and(predicates.toArray(Predicate[]::new));
        };
        return eventRepository.findAll(specification);
    }

    public EventPageResponse getEventsPage(String userId, int page, int size) {
        if (page < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page must be greater than or equal to 0.");
        }
        if (size < 1 || size > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Size must be between 1 and 100.");
        }

        Page<Event> eventsPage = eventRepository.findByUser_Id(userId, PageRequest.of(page, size, EVENT_SORT));
        return new EventPageResponse(
                eventsPage.getContent(),
                page,
                size,
                (int) eventsPage.getTotalElements(),
                eventsPage.getTotalPages(),
                eventsPage.hasNext(),
                eventsPage.hasPrevious()
        );
    }

    @Transactional
    public Event createEvent(String userId, EventRequest request) {
        validateRequest(request);
        Event event = eventRepository.save(buildEvent(resolveUser(userId), request));
        eventChangeNotifier.publish(userId, "created", 1, (int) eventRepository.countByUser_Id(userId));
        return event;
    }

    @Transactional
    public Event updateEvent(String userId, String eventId, EventRequest request) {
        validateRequest(request);
        Event existing = eventRepository.findByIdAndUser_Id(eventId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found."));
        existing.update(
                request.title().trim(),
                request.date().trim(),
                request.time().trim(),
                request.description() == null ? "" : request.description().trim(),
                request.color().trim(),
                request.attended() != null
                        ? request.attended()
                        : resolveAttendance(request.date(), existing.attended(), request.title())
        );
        Event updated = eventRepository.save(existing);
        eventChangeNotifier.publish(userId, "updated", 1, (int) eventRepository.countByUser_Id(userId));
        return updated;
    }

    @Transactional
    public void deleteEvent(String userId, String eventId) {
        Event existing = eventRepository.findByIdAndUser_Id(eventId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found."));
        eventRepository.delete(existing);
        eventChangeNotifier.publish(userId, "deleted", 1, (int) eventRepository.countByUser_Id(userId));
    }

    @Transactional
    public List<Event> addGeneratedEvents(String userId, List<EventRequest> requests) {
        requests.forEach(this::validateRequest);
        User user = resolveUser(userId);
        List<Event> generatedEvents = requests.stream()
                .map(request -> buildEvent(user, request))
                .toList();
        List<Event> savedEvents = eventRepository.saveAll(generatedEvents);
        eventChangeNotifier.publish(userId, "generated", savedEvents.size(), (int) eventRepository.countByUser_Id(userId));
        return savedEvents;
    }

    @Transactional
    public void initializeUser(String userId, boolean withSeedData) {
        User user = resolveUser(userId);
        if (!withSeedData || eventRepository.countByUser_Id(userId) > 0) {
            return;
        }

        List<Event> seedEvents = List.of(
                new Event("1", user, "Sprint Planning", "2026-02-03", "10:00", "Plan next sprint", "#4F7DF3", true),
                new Event("2", user, "Doctor Appointment", "2026-02-08", "11:00", "Annual checkup", "#10b981", false),
                new Event("3", user, "Team Lunch", "2026-03-15", "12:30", "Team building lunch", "#8b5cf6", true),
                new Event("4", user, "Product Demo", "2026-03-20", "14:00", "Present new features", "#f59e0b", true),
                new Event("5", user, "Investor Meeting", "2026-03-25", "11:00", "Funding round", "#ef4444", null),
                new Event("6", user, "Security Training", "2026-04-08", "09:30", "Quarterly training", "#4F7DF3", null)
        );
        eventRepository.saveAll(seedEvents);
    }

    private Event buildEvent(User user, EventRequest request) {
        return new Event(
                UUID.randomUUID().toString(),
                user,
                request.title().trim(),
                request.date().trim(),
                request.time().trim(),
                request.description() == null ? "" : request.description().trim(),
                request.color().trim(),
                resolveAttendance(request.date(), request.attended(), request.title())
        );
    }

    private User resolveUser(String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User session is no longer valid."));
    }

    private void validateRequest(EventRequest request) {
        try {
            LocalDate.parse(request.date());
        } catch (DateTimeParseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Date must be a real calendar date.");
        }
    }

    private LocalDate parseOptionalDate(String value, String fieldName) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(value.trim());
        } catch (DateTimeParseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, fieldName + " must be a real calendar date.");
        }
    }

    private Boolean resolveAttendance(String dateValue, Boolean currentValue, String title) {
        if (currentValue != null) {
            return currentValue;
        }
        LocalDate eventDate = LocalDate.parse(dateValue);
        if (eventDate.isAfter(LocalDate.now())) {
            return null;
        }
        return Math.abs((title + dateValue).hashCode()) % 10 >= 3;
    }
}
