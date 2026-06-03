import type { AuthResponse } from "./types";

const SESSION_KEY = "mycalendar-session";
const LAST_ACTIVITY_KEY = "mycalendar-last-activity";
export const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000;

export function getSession(): AuthResponse | null {
  if (isSessionIdleExpired()) {
    clearSession();
    return null;
  }

  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthResponse;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function saveSession(session: AuthResponse) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  recordSessionActivity();
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LAST_ACTIVITY_KEY);
}

export function recordSessionActivity() {
  localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
}

export function isSessionIdleExpired() {
  const raw = localStorage.getItem(LAST_ACTIVITY_KEY);
  if (!raw) {
    return false;
  }

  const lastActivity = Number(raw);
  return Number.isFinite(lastActivity) && Date.now() - lastActivity > SESSION_IDLE_TIMEOUT_MS;
}
