import { Pencil, Trash2, Clock } from "lucide-react";
import { Event } from "../lib/types";

interface EventListProps {
  events: Event[];
  onEdit: (event: Event) => void;
  onDelete: (id: string) => void;
}

export default function EventList({ events, onEdit, onDelete }: EventListProps) {
  // Sort events by date and time
  const sortedEvents = [...events].sort((a, b) => {
    const dateA = new Date(`${a.date}T${a.time}`);
    const dateB = new Date(`${b.date}T${b.time}`);
    return dateA.getTime() - dateB.getTime();
  });

  // Filter upcoming events
  const upcomingEvents = sortedEvents.filter((event) => {
    const eventDate = new Date(`${event.date}T${event.time}`);
    const now = new Date();
    return eventDate >= now;
  });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div>
      <h3 className="mb-4 text-card-foreground">Upcoming Events</h3>
      
      <div className="space-y-3">
        {upcomingEvents.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No upcoming events
          </p>
        ) : (
          upcomingEvents.map((event) => (
            <div
              key={event.id}
              className="bg-accent/30 rounded-lg p-3 border border-border hover:shadow-sm transition-all"
            >
              {/* Event Title with Color Indicator */}
              <div className="flex items-start gap-2 mb-2">
                <div
                  className="w-1 h-full min-h-[60px] rounded-full"
                  style={{ backgroundColor: event.color }}
                />
                <div className="flex-1">
                  <h4 className="text-sm text-card-foreground mb-1">
                    {event.title}
                  </h4>
                  <div className="mb-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span>{formatDate(event.date)}</span>
                    <span>•</span>
                    <span>{event.time}</span>
                  </div>
                  {event.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {event.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  onClick={() => onEdit(event)}
                  aria-label={`Edit ${event.title}`}
                  className="flex items-center justify-center gap-1 px-2 py-1 text-xs bg-card border border-border rounded hover:bg-accent transition-colors"
                >
                  <Pencil className="w-3 h-3" />
                  Edit
                </button>
                <button
                  onClick={() => onDelete(event.id)}
                  aria-label={`Delete ${event.title}`}
                  className="flex items-center justify-center gap-1 px-2 py-1 text-xs bg-card border border-border rounded hover:bg-destructive/10 hover:text-destructive transition-colors"
                  >
                  <Trash2 className="w-3 h-3" />
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
