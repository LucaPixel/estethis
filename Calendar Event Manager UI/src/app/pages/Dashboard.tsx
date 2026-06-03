import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, ChevronLeft, ChevronRight, LogOut, User, BarChart3, Sparkles } from "lucide-react";
import SmartEventInput from "../components/SmartEventInput";
import EventForm from "../components/EventForm";
import EventList from "../components/EventList";
import CalendarGrid from "../components/CalendarGrid";
import EventModal from "../components/EventModal";
import DeleteModal from "../components/DeleteModal";
import PreferencePanel from "../components/PreferencePanel";
import ChatPanel from "../components/ChatPanel";
import { useActivityPreferences } from "../hooks/useActivityPreferences";
import { recordAction } from "../lib/activity";
import { createEvent, deleteEvent, generateFakeEvents, getCurrentUser, getEventUpdatesUrl, getEvents, isNetworkError, logout, updateEvent } from "../lib/api";
import { clearSession, getSession } from "../lib/session";
import type { Event } from "../lib/types";

type PendingOperation =
  | { type: "create"; tempId: string; event: Omit<Event, "id"> }
  | { type: "update"; event: Event }
  | { type: "delete"; eventId: string };

export default function Dashboard() {
  const navigate = useNavigate();
  const session = useMemo(() => getSession(), []);
  
  const [events, setEvents] = useState<Event[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingFakeEvents, setIsGeneratingFakeEvents] = useState(false);
  const [isOffline, setIsOffline] = useState(typeof navigator !== "undefined" ? !navigator.onLine : false);
  const [error, setError] = useState("");
  const pendingOperationsRef = useRef<PendingOperation[]>([]);
  const syncInFlightRef = useRef(false);
  const { snapshot, updatePreferredPage } = useActivityPreferences();

  const refreshEvents = useCallback(async () => {
    if (!session) return;
    const serverEvents = await getEvents(session.token);
    setEvents(serverEvents);
    setIsOffline(false);
    setError("");
  }, [session]);

  const synchronizePendingOperations = useCallback(async () => {
    if (!session || syncInFlightRef.current || pendingOperationsRef.current.length === 0) {
      return;
    }

    syncInFlightRef.current = true;
    const operations = [...pendingOperationsRef.current];
    const idMap = new Map<string, string>();

    try {
      for (const operation of operations) {
        if (operation.type === "create") {
          const created = await createEvent(session.token, operation.event);
          idMap.set(operation.tempId, created.id);
          setEvents((current) => current.map((event) => (event.id === operation.tempId ? created : event)));
        } else if (operation.type === "update") {
          const eventId = idMap.get(operation.event.id) ?? operation.event.id;
          await updateEvent(session.token, { ...operation.event, id: eventId });
        } else {
          const eventId = idMap.get(operation.eventId) ?? operation.eventId;
          await deleteEvent(session.token, eventId);
        }
      }

      pendingOperationsRef.current = [];
      await refreshEvents();
    } catch (err) {
      if (isNetworkError(err)) {
        setIsOffline(true);
        setError("Offline mode: changes are queued in memory and will sync when the server is reachable.");
      } else {
        setError(err instanceof Error ? err.message : "Unable to synchronize queued changes.");
      }
    } finally {
      syncInFlightRef.current = false;
    }
  }, [refreshEvents, session]);

  useEffect(() => {
    if (!session) {
      navigate("/signin");
      return;
    }

    recordAction("opened_dashboard");

    getCurrentUser(session.token)
      .then(() => getEvents(session.token))
      .then((serverEvents) => {
        setEvents(serverEvents);
        setIsOffline(false);
      })
      .catch((err) => {
        if (isNetworkError(err)) {
          setIsOffline(true);
          setError("Offline mode: the server is unreachable. Changes will stay in memory until it reconnects.");
          return;
        }
        setError(err instanceof Error ? err.message : "Unable to load events.");
        clearSession();
        navigate("/signin");
      })
      .finally(() => setIsLoading(false));
  }, [navigate, session]);

  useEffect(() => {
    const updateOnlineState = () => {
      const offline = !navigator.onLine;
      setIsOffline(offline);
      if (!offline) {
        void synchronizePendingOperations();
      }
    };

    window.addEventListener("online", updateOnlineState);
    window.addEventListener("offline", updateOnlineState);
    return () => {
      window.removeEventListener("online", updateOnlineState);
      window.removeEventListener("offline", updateOnlineState);
    };
  }, [synchronizePendingOperations]);

  useEffect(() => {
    if (!session || isOffline) {
      return;
    }

    const socket = new WebSocket(getEventUpdatesUrl(session.token));
    socket.onmessage = () => {
      void refreshEvents();
    };
    socket.onerror = () => {
      setIsOffline(true);
    };

    return () => socket.close();
  }, [isOffline, refreshEvents, session]);

  const handleAddEvent = async (event: Omit<Event, "id">) => {
    if (!session) return;
    try {
      const created = await createEvent(session.token, event);
      setEvents((current) => [...current, created]);
      setIsOffline(false);
      setError("");
      recordAction(`created_event:${created.title}`);
    } catch (err) {
      if (isNetworkError(err)) {
        const tempId = `local-${crypto.randomUUID()}`;
        pendingOperationsRef.current.push({ type: "create", tempId, event });
        setEvents((current) => [...current, { ...event, id: tempId }]);
        setIsOffline(true);
        setError("Offline mode: event creation is queued in memory.");
        return;
      }
      setError(err instanceof Error ? err.message : "Unable to create event.");
    }
  };

  const handleEditEvent = async (updatedEvent: Event) => {
    if (!session) return;
    try {
      const saved = await updateEvent(session.token, updatedEvent);
      setEvents((current) => current.map((event) => (event.id === saved.id ? saved : event)));
      setEditingEvent(null);
      setIsOffline(false);
      setError("");
      recordAction(`updated_event:${saved.title}`);
    } catch (err) {
      if (isNetworkError(err)) {
        pendingOperationsRef.current.push({ type: "update", event: updatedEvent });
        setEvents((current) => current.map((event) => (event.id === updatedEvent.id ? updatedEvent : event)));
        setEditingEvent(null);
        setIsOffline(true);
        setError("Offline mode: event update is queued in memory.");
        return;
      }
      setError(err instanceof Error ? err.message : "Unable to update event.");
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (!session) return;
    try {
      await deleteEvent(session.token, id);
      setEvents((current) => current.filter((event) => event.id !== id));
      setEditingEvent((current) => (current?.id === id ? null : current));
      setDeletingEventId(null);
      setIsOffline(false);
      setError("");
      recordAction(`deleted_event:${id}`);
    } catch (err) {
      if (isNetworkError(err)) {
        pendingOperationsRef.current.push({ type: "delete", eventId: id });
        setEvents((current) => current.filter((event) => event.id !== id));
        setEditingEvent((current) => (current?.id === id ? null : current));
        setDeletingEventId(null);
        setIsOffline(true);
        setError("Offline mode: event deletion is queued in memory.");
        return;
      }
      setError(err instanceof Error ? err.message : "Unable to delete event.");
    }
  };

  const handleGenerateFakeEvents = async () => {
    if (!session || isGeneratingFakeEvents) return;

    setIsGeneratingFakeEvents(true);
    try {
      const generatedEvents = await generateFakeEvents(session.token, { batchSize: 5 });
      setEvents((current) => [...current, ...generatedEvents]);
      setIsOffline(false);
      setError("");
      recordAction(`generated_fake_events:${generatedEvents.length}`);
    } catch (err) {
      if (isNetworkError(err)) {
        setIsOffline(true);
        setError("Offline mode: fake events can only be generated while the backend is reachable.");
        return;
      }
      setError(err instanceof Error ? err.message : "Unable to generate fake events.");
    } finally {
      setIsGeneratingFakeEvents(false);
    }
  };

  const handlePreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleLogout = () => {
    recordAction("logged_out");
    if (session) {
      void logout(session.token).catch(() => undefined);
    }
    clearSession();
    navigate("/signin");
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation Bar */}
      <header className="bg-card border-b border-border px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl text-foreground">MyCalendar</h1>
            </div>

            {/* Today Button */}
            <button
              onClick={handleToday}
              className="w-full px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors sm:w-auto"
            >
              Today
            </button>

            {/* Month Navigation */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2 sm:justify-start sm:border-0 sm:px-0 sm:py-0">
              <button
                onClick={handlePreviousMonth}
                className="p-2 hover:bg-accent rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="min-w-0 flex-1 text-center text-sm sm:min-w-[140px] sm:text-base">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </span>
              <button
                onClick={handleNextMonth}
                className="p-2 hover:bg-accent rounded-lg transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* User Actions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-center">
            <button
              onClick={() => {
                recordAction("opened_statistics");
                navigate('/statistics');
              }}
              className="flex items-center justify-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors"
            >
              <BarChart3 className="w-4 h-4" />
              Statistics
            </button>
            <div className="hidden w-9 h-9 rounded-full bg-primary/10 sm:flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 flex-col xl:flex-row xl:overflow-hidden">
        {/* Left Sidebar - Event Input */}
        <aside className="w-full bg-card border-b border-border p-4 sm:p-6 xl:w-80 xl:border-b-0 xl:border-r xl:overflow-y-auto">
          {isOffline && (
            <p className="mb-4 rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
              Offline mode active
            </p>
          )}
          {error && <p className="mb-4 text-sm text-destructive">{error}</p>}
          <PreferencePanel
            preferredPage={snapshot.preferredPage}
            lastRoute={snapshot.lastRoute}
            lastAction={snapshot.lastAction}
            lastVisitedAt={snapshot.lastVisitedAt}
            routeVisits={snapshot.routeVisits}
            onPreferredPageChange={updatePreferredPage}
          />
          <div className="my-6 h-px bg-border" />
          <button
            onClick={handleGenerateFakeEvents}
            disabled={isGeneratingFakeEvents || isOffline}
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-primary px-4 py-2 text-sm text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {isGeneratingFakeEvents ? "Generating..." : "Generate Fake Events"}
          </button>
          <SmartEventInput onAddEvent={handleAddEvent} />
          <EventForm onAddEvent={handleAddEvent} />
          <EventList
            events={events}
            onEdit={setEditingEvent}
            onDelete={setDeletingEventId}
          />
          {session && <ChatPanel session={session} />}
        </aside>

        {/* Calendar Grid */}
        <main className="flex-1 p-4 sm:p-6 xl:overflow-y-auto">
          {isLoading ? (
            <div className="bg-card rounded-2xl shadow-lg p-6">Loading calendar...</div>
          ) : (
            <CalendarGrid
              currentDate={currentDate}
              events={events}
              onEventClick={setEditingEvent}
            />
          )}
        </main>
      </div>

      {/* Edit Event Modal */}
      {editingEvent && (
        <EventModal
          event={editingEvent}
          onSave={handleEditEvent}
          onDelete={handleDeleteEvent}
          onClose={() => setEditingEvent(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingEventId && (
        <DeleteModal
          onConfirm={() => handleDeleteEvent(deletingEventId)}
          onCancel={() => setDeletingEventId(null)}
        />
      )}
    </div>
  );
}
