import type { AuthResponse, ChatMessage, Event, EventGeneratorRequest, EventGeneratorStatusResponse, PasswordResetResponse, SignInChallengeResponse, StatisticsResponse } from "./types";

const DEFAULT_API_BASE_URL =
  import.meta.env.DEV
    ? (typeof window === "undefined"
        ? "https://localhost:8443/api"
        : "https://localhost:8443/api")
    : (typeof window === "undefined"
        ? "https://localhost:8443/api"
        : `${window.location.origin}/api`);
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL;
const WS_BASE_URL = API_BASE_URL.replace(/^http/, "ws").replace(/\/api$/, "");

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let message = "Request failed.";
    try {
      const body = await response.json();
      message = body.message ?? message;
    } catch {
      // Ignore malformed error bodies.
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export function signIn(email: string, password: string) {
  return request<SignInChallengeResponse>("/auth/signin", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function verifySignIn(challengeToken: string, verificationCode: string, securityAnswer: string) {
  return request<AuthResponse>("/auth/signin/verify", {
    method: "POST",
    body: JSON.stringify({ challengeToken, verificationCode, securityAnswer }),
  });
}

export function signUp(username: string, email: string, password: string, securityAnswer: string) {
  return request<AuthResponse>("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ username, email, password, securityAnswer }),
  });
}

export function requestPasswordReset(email: string) {
  return request<PasswordResetResponse>("/auth/password/forgot", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(resetToken: string, newPassword: string) {
  return request<void>("/auth/password/reset", {
    method: "POST",
    body: JSON.stringify({ resetToken, newPassword }),
  });
}

export function getCurrentUser(token: string) {
  return request<AuthResponse["user"]>("/auth/me", {}, token);
}

export function logout(token: string) {
  return request<void>("/auth/logout", {
    method: "POST",
  }, token);
}

export function getEvents(token: string) {
  return request<Event[]>("/events", {}, token);
}

export function createEvent(token: string, event: Omit<Event, "id">) {
  return request<Event>("/events", {
    method: "POST",
    body: JSON.stringify(event),
  }, token);
}

export function updateEvent(token: string, event: Event) {
  return request<Event>(`/events/${event.id}`, {
    method: "PUT",
    body: JSON.stringify(event),
  }, token);
}

export function deleteEvent(token: string, eventId: string) {
  return request<void>(`/events/${eventId}`, {
    method: "DELETE",
  }, token);
}

export function getStatistics(token: string) {
  return request<StatisticsResponse>("/statistics", {}, token);
}

export function generateFakeEvents(token: string, generatorRequest: EventGeneratorRequest = { batchSize: 5 }) {
  return request<Event[]>("/events/generator/generate", {
    method: "POST",
    body: JSON.stringify(generatorRequest),
  }, token);
}

export function startFakeEventGenerator(token: string, generatorRequest: EventGeneratorRequest = {}) {
  return request<EventGeneratorStatusResponse>("/events/generator/start", {
    method: "POST",
    body: JSON.stringify(generatorRequest),
  }, token);
}

export function stopFakeEventGenerator(token: string) {
  return request<EventGeneratorStatusResponse>("/events/generator/stop", {
    method: "POST",
  }, token);
}

export function getEventUpdatesUrl(token: string) {
  return `${WS_BASE_URL}/ws/events?token=${encodeURIComponent(token)}`;
}

export function getChatMessages(token: string, limit = 50) {
  return request<ChatMessage[]>(`/chat/messages?limit=${limit}`, {}, token);
}

export function getChatUrl(token: string) {
  return `${WS_BASE_URL}/ws/chat?token=${encodeURIComponent(token)}`;
}

export function isNetworkError(error: unknown) {
  return error instanceof TypeError || (typeof navigator !== "undefined" && !navigator.onLine);
}
