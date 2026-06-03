package com.example.demo.stats;

import com.example.demo.event.Event;

import java.util.List;

public record StatisticsResponse(
        int totalEvents,
        int attendedEvents,
        int missedEvents,
        int upcomingEvents,
        int pastEvents,
        int attendanceRate,
        List<MonthlyTrendPoint> monthlyData,
        List<NamedValue> timeDistribution,
        List<NamedValue> attendanceData,
        List<MonthlySummaryRow> monthlyTableData,
        List<Event> recentEvents,
        List<Event> upcomingEventsList
) {
    public record MonthlyTrendPoint(String month, int total, int attended, int missed) {}
    public record NamedValue(String name, int value) {}
    public record MonthlySummaryRow(String month, int total, int attended, int missed, int rate) {}
}
