import { FormEvent, useEffect, useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { getChatMessages, getChatUrl } from "../lib/api";
import type { AuthResponse } from "../lib/types";
import type { ChatMessage } from "../lib/types";

interface ChatPanelProps {
  session: AuthResponse;
}

export default function ChatPanel({ session }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let cancelled = false;

    getChatMessages(session.token)
      .then((history) => {
        if (!cancelled) {
          setMessages(history);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load chat history.");
        }
      });

    const socket = new WebSocket(getChatUrl(session.token));
    socketRef.current = socket;
    socket.onopen = () => setConnected(true);
    socket.onclose = () => setConnected(false);
    socket.onerror = () => {
      setConnected(false);
      setError("Chat connection is unavailable.");
    };
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as ChatMessage | { error: string };
      if ("error" in message) {
        setError(message.error);
        return;
      }
      setMessages((current) => [...current.slice(-49), message]);
      setError("");
    };

    return () => {
      cancelled = true;
      socket.close();
    };
  }, [session.token]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || socketRef.current?.readyState !== WebSocket.OPEN) {
      return;
    }
    socketRef.current.send(JSON.stringify({ content }));
    setDraft("");
  };

  return (
    <section className="mt-6 border-t border-border pt-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-primary" />
          <h2 className="text-sm text-foreground">Team chat</h2>
        </div>
        <span className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-500" : "bg-muted-foreground"}`} />
      </div>
      <div className="h-52 overflow-y-auto rounded-lg border border-border bg-background p-3">
        {messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">No messages yet.</p>
        ) : (
          <div className="space-y-3">
            {messages.map((message) => (
              <div key={message.id} className={message.userId === session.user.id ? "text-right" : ""}>
                <p className="text-xs text-muted-foreground">{message.username}</p>
                <p className="inline-block max-w-full rounded-lg bg-muted px-3 py-2 text-sm text-foreground">
                  {message.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          maxLength={500}
          placeholder="Message"
        />
        <button
          type="submit"
          disabled={!connected || !draft.trim()}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
