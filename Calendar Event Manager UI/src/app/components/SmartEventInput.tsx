import { useState } from "react";
import { Sparkles, Calendar } from "lucide-react";
import { Event } from "../lib/types";

interface SmartEventInputProps {
  onAddEvent: (event: Omit<Event, "id">) => void;
}

const EVENT_COLORS = [
  "#4F7DF3",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
];

export default function SmartEventInput({ onAddEvent }: SmartEventInputProps) {
  const [input, setInput] = useState("");
  const [preview, setPreview] = useState<Omit<Event, "id"> | null>(null);

  const parseEventText = (text: string): Omit<Event, "id"> | null => {
    if (!text.trim()) return null;

    let remainingText = text.toLowerCase();
    let date = "";
    let time = "";

    // Current date reference (using today's date as March 13, 2026 - Friday)
    const today = new Date(2026, 2, 13);
    
    // Parse time patterns
    const timePatterns = [
      // 3pm, 3:30pm, 3:30 pm
      /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i,
      // 15:30, 14:00 (24-hour format)
      /\b(\d{1,2}):(\d{2})\b/,
      // at 3, at 15
      /\bat\s+(\d{1,2})\b/,
    ];

    for (const pattern of timePatterns) {
      const match = remainingText.match(pattern);
      if (match) {
        let hours = parseInt(match[1]);
        const minutes = match[2] ? parseInt(match[2]) : 0;
        const meridiem = match[3]?.toLowerCase();

        if (meridiem === "pm" && hours < 12) hours += 12;
        if (meridiem === "am" && hours === 12) hours = 0;

        time = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
        remainingText = remainingText.replace(match[0], "");
        break;
      }
    }

    // Parse date patterns
    const datePatterns: Array<{
      pattern: RegExp;
      getDays: (match: RegExpMatchArray) => number;
    }> = [
      // tomorrow, tmr
      {
        pattern: /\b(tomorrow|tmr)\b/i,
        getDays: () => 1,
      },
      // today
      {
        pattern: /\btoday\b/i,
        getDays: () => 0,
      },
      // next monday, next week, next month
      {
        pattern: /\bnext\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
        getDays: (match) => {
          const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
          const targetDay = days.indexOf(match[1].toLowerCase());
          const currentDay = today.getDay();
          let daysUntil = targetDay - currentDay;
          if (daysUntil <= 0) daysUntil += 7;
          return daysUntil;
        },
      },
      // this monday, this friday
      {
        pattern: /\bthis\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
        getDays: (match) => {
          const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
          const targetDay = days.indexOf(match[1].toLowerCase());
          const currentDay = today.getDay();
          let daysUntil = targetDay - currentDay;
          if (daysUntil < 0) daysUntil += 7;
          return daysUntil;
        },
      },
      // in 3 days, in 5 days
      {
        pattern: /\bin\s+(\d+)\s+days?\b/i,
        getDays: (match) => parseInt(match[1]),
      },
      // Specific date: march 15, mar 15, 3/15, 03/15
      {
        pattern: /\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+(\d{1,2})\b/i,
        getDays: (match) => {
          const months = {
            january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2,
            april: 3, apr: 3, may: 4, june: 5, jun: 5, july: 6, jul: 6,
            august: 7, aug: 7, september: 8, sep: 8, october: 9, oct: 9,
            november: 10, nov: 10, december: 11, dec: 11,
          };
          const month = months[match[1].toLowerCase() as keyof typeof months];
          const day = parseInt(match[2]);
          const targetDate = new Date(today.getFullYear(), month, day);
          if (targetDate < today) targetDate.setFullYear(today.getFullYear() + 1);
          const diffTime = targetDate.getTime() - today.getTime();
          return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        },
      },
      // MM/DD format
      {
        pattern: /\b(\d{1,2})\/(\d{1,2})\b/,
        getDays: (match) => {
          const month = parseInt(match[1]) - 1;
          const day = parseInt(match[2]);
          const targetDate = new Date(today.getFullYear(), month, day);
          if (targetDate < today) targetDate.setFullYear(today.getFullYear() + 1);
          const diffTime = targetDate.getTime() - today.getTime();
          return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        },
      },
    ];

    let daysToAdd = 0;
    for (const { pattern, getDays } of datePatterns) {
      const match = remainingText.match(pattern);
      if (match) {
        daysToAdd = getDays(match);
        remainingText = remainingText.replace(match[0], "");
        break;
      }
    }

    // Calculate the date
    const eventDate = new Date(today);
    eventDate.setDate(today.getDate() + daysToAdd);
    date = `${eventDate.getFullYear()}-${String(eventDate.getMonth() + 1).padStart(2, "0")}-${String(eventDate.getDate()).padStart(2, "0")}`;

    // Default time if not specified
    if (!time) {
      time = "09:00";
    }

    // Clean up the title - remove common words and extra spaces
    let title = remainingText
      .replace(/\bat\b/g, "")
      .replace(/\bon\b/g, "")
      .replace(/\s+/g, " ")
      .trim();

    // If no title extracted, use original text
    if (!title) {
      title = text.trim();
    } else {
      // Capitalize first letter
      title = title.charAt(0).toUpperCase() + title.slice(1);
    }

    // Random color
    const color = EVENT_COLORS[Math.floor(Math.random() * EVENT_COLORS.length)];

    return {
      title,
      date,
      time,
      description: "",
      color,
    };
  };

  const handleInputChange = (value: string) => {
    setInput(value);
    const parsed = parseEventText(value);
    setPreview(parsed);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (preview) {
      onAddEvent(preview);
      setInput("");
      setPreview(null);
    }
  };

  const formatPreviewDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="mb-6 p-4 bg-gradient-to-br from-primary/5 to-purple-500/5 rounded-xl border border-primary/20">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 text-primary" />
        <h3 className="text-sm text-card-foreground">Quick Add with AI</h3>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder='Try "Team meeting tomorrow at 3pm"'
            className="w-full px-4 py-3 pr-12 bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all"
          />
          <button
            type="submit"
            disabled={!preview}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary text-white rounded-lg hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Calendar className="w-4 h-4" />
          </button>
        </div>

        {/* Preview */}
        {preview && (
          <div className="mt-3 p-3 bg-card rounded-lg border border-border">
            <div className="text-xs text-muted-foreground mb-1">Preview:</div>
            <div className="flex items-start gap-2">
              <div
                className="w-1 h-full min-h-[40px] rounded-full"
                style={{ backgroundColor: preview.color }}
              />
              <div className="flex-1">
                <div className="text-sm text-card-foreground">
                  {preview.title}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {formatPreviewDate(preview.date)} at {preview.time}
                </div>
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Examples */}
      <div className="mt-3 pt-3 border-t border-border/50">
        <div className="text-xs text-muted-foreground mb-2">Examples:</div>
        <div className="flex flex-wrap gap-1">
          {[
            "Lunch tomorrow at 12pm",
            "Meeting next Monday 2pm",
            "Dentist March 20 at 10am",
          ].map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => handleInputChange(example)}
              className="px-2 py-1 bg-card border border-border rounded text-xs hover:bg-accent transition-colors"
            >
              {example}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
