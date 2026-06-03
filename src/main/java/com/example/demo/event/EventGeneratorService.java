package com.example.demo.event;

import jakarta.annotation.PreDestroy;
import net.datafaker.Faker;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

@Service
public class EventGeneratorService {

    private static final int DEFAULT_BATCH_SIZE = 3;
    private static final long DEFAULT_INTERVAL_MS = 8_000L;
    private static final int MIN_BATCH_SIZE = 1;
    private static final int MAX_BATCH_SIZE = 10;
    private static final long MIN_INTERVAL_MS = 1_000L;
    private static final long MAX_INTERVAL_MS = 60_000L;

    private static final String[] COLORS = {
            "#4F7DF3", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#ef4444"
    };
    private static final String[] EVENT_TYPES = {
            "Planning Session", "Design Review", "Client Workshop", "Roadmap Sync",
            "Release Readiness", "Budget Review", "Stakeholder Demo", "Retrospective"
    };

    private final Map<String, GeneratorLoop> loopsByUserId = new ConcurrentHashMap<>();
    private final ScheduledExecutorService executorService = Executors.newScheduledThreadPool(2);
    private final EventService eventService;
    private final Random random = new Random();
    private final Faker faker = new Faker();

    public EventGeneratorService(EventService eventService) {
        this.eventService = eventService;
    }

    public EventGeneratorStatusResponse start(String userId, EventGeneratorRequest request) {
        GeneratorLoop existingLoop = loopsByUserId.get(userId);
        if (existingLoop != null) {
            return existingLoop.toResponse();
        }

        int batchSize = normalizeBatchSize(request == null ? null : request.batchSize());
        long intervalMs = normalizeInterval(request == null ? null : request.intervalMs());

        ScheduledFuture<?> future = executorService.scheduleWithFixedDelay(
                () -> eventService.addGeneratedEvents(userId, buildBatch(batchSize)),
                0L,
                intervalMs,
                TimeUnit.MILLISECONDS
        );

        GeneratorLoop newLoop = new GeneratorLoop(batchSize, intervalMs, future);
        GeneratorLoop raceWinner = loopsByUserId.putIfAbsent(userId, newLoop);
        if (raceWinner != null) {
            future.cancel(true);
            return raceWinner.toResponse();
        }
        return newLoop.toResponse();
    }

    public List<Event> generate(String userId, EventGeneratorRequest request) {
        int batchSize = normalizeBatchSize(request == null ? null : request.batchSize());
        return eventService.addGeneratedEvents(userId, buildBatch(batchSize));
    }

    public EventGeneratorStatusResponse stop(String userId) {
        GeneratorLoop loop = loopsByUserId.remove(userId);
        if (loop != null) {
            loop.future().cancel(true);
        }
        return new EventGeneratorStatusResponse(false, 0, 0L);
    }

    @PreDestroy
    void shutdown() {
        loopsByUserId.values().forEach(loop -> loop.future().cancel(true));
        executorService.shutdownNow();
    }

    private List<EventRequest> buildBatch(int batchSize) {
        List<EventRequest> requests = new ArrayList<>(batchSize);
        for (int index = 0; index < batchSize; index++) {
            LocalDate date = LocalDate.now().plusDays(random.nextInt(45) - 10L);
            int hour = 8 + random.nextInt(10);
            int minute = random.nextBoolean() ? 0 : 30;
            String projectName = faker.company().name();
            String eventType = faker.options().option(EVENT_TYPES);
            requests.add(new EventRequest(
                    projectName + " " + eventType,
                    date.toString(),
                    String.format("%02d:%02d", hour, minute),
                    "Fake project event for " + faker.job().title() + ": " + faker.lorem().sentence(),
                    COLORS[random.nextInt(COLORS.length)],
                    null
            ));
        }
        return requests;
    }

    private int normalizeBatchSize(Integer value) {
        if (value == null) {
            return DEFAULT_BATCH_SIZE;
        }
        return Math.max(MIN_BATCH_SIZE, Math.min(MAX_BATCH_SIZE, value));
    }

    private long normalizeInterval(Long value) {
        if (value == null) {
            return DEFAULT_INTERVAL_MS;
        }
        return Math.max(MIN_INTERVAL_MS, Math.min(MAX_INTERVAL_MS, value));
    }

    private record GeneratorLoop(int batchSize, long intervalMs, ScheduledFuture<?> future) {
        private EventGeneratorStatusResponse toResponse() {
            return new EventGeneratorStatusResponse(true, batchSize, intervalMs);
        }
    }
}
