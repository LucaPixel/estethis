import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Event } from "../lib/types";

interface EventModalProps {
  event: Event;
  onSave: (event: Event) => void;
  onDelete: (eventId: string) => void;
  onClose: () => void;
}

const EVENT_COLORS = [
  { name: "Blue", value: "#4F7DF3" },
  { name: "Green", value: "#10b981" },
  { name: "Orange", value: "#f59e0b" },
  { name: "Purple", value: "#8b5cf6" },
  { name: "Pink", value: "#ec4899" },
  { name: "Red", value: "#ef4444" },
];

export default function EventModal({ event, onSave, onDelete, onClose }: EventModalProps) {
  const [title, setTitle] = useState(event.title);
  const [date, setDate] = useState(event.date);
  const [time, setTime] = useState(event.time);
  const [description, setDescription] = useState(event.description);
  const [color, setColor] = useState(event.color);
  const [error, setError] = useState("");

  useEffect(() => {
    setTitle(event.title);
    setDate(event.date);
    setTime(event.time);
    setDescription(event.description);
    setColor(event.color);
    setError("");
  }, [event]);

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

    onSave({
      ...event,
      title: title.trim(),
      date,
      time,
      description: description.trim(),
      color,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-event-title"
        className="bg-card rounded-2xl shadow-2xl w-full max-w-md"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 id="edit-event-title" className="text-xl text-card-foreground">Edit Event</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-accent rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <p className="text-sm text-destructive">{error}</p>}
          {/* Event Title */}
          <div>
            <label htmlFor="edit-title" className="block mb-2 text-sm text-card-foreground">
              Event Title
            </label>
            <input
              id="edit-title"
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
            <label htmlFor="edit-date" className="block mb-2 text-sm text-card-foreground">
              Date
            </label>
            <input
              id="edit-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full px-3 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all"
            />
          </div>

          {/* Time Picker */}
          <div>
            <label htmlFor="edit-time" className="block mb-2 text-sm text-card-foreground">
              Time
            </label>
            <input
              id="edit-time"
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
            <label htmlFor="edit-description" className="block mb-2 text-sm text-card-foreground">
              Description
            </label>
            <textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add description (optional)"
              rows={3}
              maxLength={500}
              className="w-full px-3 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
            />
          </div>

          {/* Buttons */}
          <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onDelete(event.id)}
              className="py-2.5 border border-destructive/30 text-destructive rounded-lg hover:bg-destructive/10 transition-colors"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 border border-border rounded-lg hover:bg-accent transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="py-2.5 bg-primary text-white rounded-lg hover:opacity-90 transition-all"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
