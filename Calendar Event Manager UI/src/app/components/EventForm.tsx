import { useState } from "react";
import { Plus } from "lucide-react";
import { Event } from "../lib/types";

interface EventFormProps {
  onAddEvent: (event: Omit<Event, "id">) => void;
}

const EVENT_COLORS = [
  { name: "Blue", value: "#4F7DF3" },
  { name: "Green", value: "#10b981" },
  { name: "Orange", value: "#f59e0b" },
  { name: "Purple", value: "#8b5cf6" },
  { name: "Pink", value: "#ec4899" },
  { name: "Red", value: "#ef4444" },
];

export default function EventForm({ onAddEvent }: EventFormProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(EVENT_COLORS[0].value);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !date || !time) {
      setError("Title, date, and time are required.");
      return;
    }
    if (title.trim().length > 100) {
      setError("Title must be at most 100 characters.");
      return;
    }
    if (description.length > 500) {
      setError("Description must be at most 500 characters.");
      return;
    }

    onAddEvent({
      title: title.trim(),
      date,
      time,
      description: description.trim(),
      color,
    });

    // Reset form
    setError("");
    setTitle("");
    setDate("");
    setTime("");
    setDescription("");
    setColor(EVENT_COLORS[0].value);
  };

  return (
    <div className="mb-8">
      {/* Separator */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px bg-border"></div>
        <span className="text-xs text-muted-foreground">Or add manually</span>
        <div className="flex-1 h-px bg-border"></div>
      </div>

      <h3 className="mb-4 text-card-foreground">Add Event</h3>
      {error && <p className="mb-3 text-sm text-destructive">{error}</p>}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Event Title */}
        <div>
          <label htmlFor="title" className="block mb-2 text-sm text-card-foreground">
            Event Title
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter event title"
            required
            maxLength={100}
            className="w-full px-3 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all"
          />
        </div>

        {/* Date Picker */}
        <div>
          <label htmlFor="date" className="block mb-2 text-sm text-card-foreground">
            Date
          </label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full px-3 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all"
          />
        </div>

        {/* Time Picker */}
        <div>
          <label htmlFor="time" className="block mb-2 text-sm text-card-foreground">
            Time
          </label>
          <input
            id="time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required
            className="w-full px-3 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all"
          />
        </div>

        {/* Color Picker */}
        <div>
          <label className="block mb-2 text-sm text-card-foreground">
            Color
          </label>
          <div className="flex gap-2">
            {EVENT_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setColor(c.value)}
                className={`w-8 h-8 rounded-full transition-all ${
                  color === c.value ? "ring-2 ring-offset-2 ring-primary" : ""
                }`}
                style={{ backgroundColor: c.value }}
                title={c.name}
              />
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block mb-2 text-sm text-card-foreground">
            Description
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add description (optional)"
            rows={3}
            maxLength={500}
            className="w-full px-3 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
          />
        </div>

        {/* Add Event Button */}
        <button
          type="submit"
          className="w-full py-2.5 bg-primary text-white rounded-lg hover:opacity-90 transition-all flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Event
        </button>
      </form>
    </div>
  );
}
