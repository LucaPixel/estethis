import { Event } from "../lib/types";

interface CalendarGridProps {
  currentDate: Date;
  events: Event[];
  onEventClick: (event: Event) => void;
}

export default function CalendarGrid({ currentDate, events, onEventClick }: CalendarGridProps) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Get first day of month and total days
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Build calendar grid
  const calendarDays: (number | null)[] = [];

  // Previous month days
  for (let i = firstDay - 1; i >= 0; i--) {
    calendarDays.push(-(daysInPrevMonth - i));
  }

  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(i);
  }

  // Next month days to complete the grid
  const remainingDays = 42 - calendarDays.length; // 6 rows * 7 days
  for (let i = 1; i <= remainingDays; i++) {
    calendarDays.push(-(i + 100)); // Negative for next month
  }

  const getEventsForDay = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return events.filter((event) => event.date === dateStr);
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    );
  };

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="bg-card rounded-2xl shadow-lg p-3 sm:p-6">
      {/* Week Day Headers */}
      <div className="mb-3 grid grid-cols-7 gap-1 sm:mb-4 sm:gap-2">
        {weekDays.map((day) => (
          <div
            key={day}
            className="py-1 text-center text-[10px] text-muted-foreground sm:py-2 sm:text-sm"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {calendarDays.map((day, index) => {
          const isCurrentMonth = day > 0 && day <= daysInMonth;
          const actualDay = day > 0 && day <= daysInMonth ? day : Math.abs(day) % 100;
          const dayEvents = isCurrentMonth ? getEventsForDay(actualDay) : [];
          const today = isCurrentMonth && isToday(actualDay);

          return (
            <div
              key={index}
              className={`min-h-[72px] p-1 border border-border rounded-lg sm:min-h-[120px] sm:p-2 ${
                isCurrentMonth ? "bg-card" : "bg-muted/20"
              } ${today ? "ring-2 ring-primary" : ""}`}
            >
              {/* Day Number */}
              <div
                className={`mb-1 text-[11px] sm:mb-2 sm:text-sm ${
                  isCurrentMonth ? "text-card-foreground" : "text-muted-foreground"
                } ${today ? "font-semibold" : ""}`}
              >
                {actualDay}
              </div>

              {/* Events */}
              <div className="space-y-1">
                {dayEvents.slice(0, 2).map((event) => (
                  <button
                    key={event.id}
                    onClick={() => onEventClick(event)}
                    className="w-full rounded px-1.5 py-1 text-left text-[10px] text-white transition-opacity hover:opacity-80 sm:px-2 sm:text-xs"
                    style={{ backgroundColor: event.color }}
                    title={event.title}
                  >
                    <span className="hidden sm:inline">{event.time} </span>
                    <span className="block truncate">{event.title}</span>
                  </button>
                ))}
                {dayEvents.length > 2 && (
                  <div className="px-1 text-[10px] text-muted-foreground sm:px-2 sm:text-xs">
                    +{dayEvents.length - 2} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
