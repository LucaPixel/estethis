package com.example.demo.stats;

import com.example.demo.event.Event;
import com.example.demo.event.EventService;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class StatisticsService {

    private final EventService eventService;

    public StatisticsService(EventService eventService) {
        this.eventService = eventService;
    }

    public StatisticsResponse buildForUser(String userId) {
        List<Event> events = eventService.getEvents(userId);
        LocalDate today = LocalDate.now();

        int totalEvents = events.size();
        int upcomingEvents = (int) events.stream()
                .filter(event -> LocalDate.parse(event.date()).isAfter(today.minusDays(1)))
                .count();
        int pastEvents = totalEvents - upcomingEvents;
        int attendedEvents = (int) events.stream().filter(event -> Boolean.TRUE.equals(event.attended())).count();
        int missedEvents = (int) events.stream().filter(event -> Boolean.FALSE.equals(event.attended())).count();
        int attendanceRate = attendedEvents + missedEvents == 0
                ? 0
                : Math.round((attendedEvents * 100f) / (attendedEvents + missedEvents));

        Map<YearMonth, List<Event>> eventsByMonth = new LinkedHashMap<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth month = YearMonth.now().minusMonths(i);
            eventsByMonth.put(month, new ArrayList<>());
        }
        for (Event event : events) {
            YearMonth month = YearMonth.parse(event.date().substring(0, 7));
            if (eventsByMonth.containsKey(month)) {
                eventsByMonth.get(month).add(event);
            }
        }

        List<StatisticsResponse.MonthlyTrendPoint> monthlyData = eventsByMonth.entrySet().stream()
                .map(entry -> new StatisticsResponse.MonthlyTrendPoint(
                        entry.getKey().getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                        entry.getValue().size(),
                        (int) entry.getValue().stream().filter(event -> Boolean.TRUE.equals(event.attended())).count(),
                        (int) entry.getValue().stream().filter(event -> Boolean.FALSE.equals(event.attended())).count()
                ))
                .toList();

        Map<String, Integer> timeSlots = new LinkedHashMap<>();
        timeSlots.put("Morning", 0);
        timeSlots.put("Afternoon", 0);
        timeSlots.put("Evening", 0);
        timeSlots.put("Night", 0);
        for (Event event : events) {
            int hour = Integer.parseInt(event.time().substring(0, 2));
            if (hour >= 5 && hour < 12) {
                timeSlots.computeIfPresent("Morning", (key, value) -> value + 1);
            } else if (hour < 17) {
                timeSlots.computeIfPresent("Afternoon", (key, value) -> value + 1);
            } else if (hour < 21) {
                timeSlots.computeIfPresent("Evening", (key, value) -> value + 1);
            } else {
                timeSlots.computeIfPresent("Night", (key, value) -> value + 1);
            }
        }

        List<StatisticsResponse.NamedValue> timeDistribution = timeSlots.entrySet().stream()
                .map(entry -> new StatisticsResponse.NamedValue(entry.getKey(), entry.getValue()))
                .toList();

        List<StatisticsResponse.NamedValue> attendanceData = List.of(
                new StatisticsResponse.NamedValue("Attended", attendedEvents),
                new StatisticsResponse.NamedValue("Missed", missedEvents)
        );

        List<StatisticsResponse.MonthlySummaryRow> monthlyTableData = eventsByMonth.entrySet().stream()
                .map(entry -> {
                    int attended = (int) entry.getValue().stream().filter(event -> Boolean.TRUE.equals(event.attended())).count();
                    int missed = (int) entry.getValue().stream().filter(event -> Boolean.FALSE.equals(event.attended())).count();
                    int completed = attended + missed;
                    int rate = completed == 0 ? 0 : Math.round((attended * 100f) / completed);
                    return new StatisticsResponse.MonthlySummaryRow(
                            entry.getKey().getMonth().getDisplayName(TextStyle.FULL, Locale.ENGLISH) + " " + entry.getKey().getYear(),
                            entry.getValue().size(),
                            attended,
                            missed,
                            rate
                    );
                })
                .toList();

        List<Event> recentEvents = events.stream()
                .sorted(Comparator.comparing(Event::date).thenComparing(Event::time).reversed())
                .limit(10)
                .toList();

        List<Event> upcomingEventsList = events.stream()
                .filter(event -> LocalDate.parse(event.date()).isAfter(today.minusDays(1)))
                .sorted(Comparator.comparing(Event::date).thenComparing(Event::time))
                .limit(10)
                .toList();

        return new StatisticsResponse(
                totalEvents,
                attendedEvents,
                missedEvents,
                upcomingEvents,
                pastEvents,
                attendanceRate,
                monthlyData,
                timeDistribution,
                attendanceData,
                monthlyTableData,
                recentEvents,
                upcomingEventsList
        );
    }
}
