export interface CookieOptions {
  maxAge?: number;
  path?: string;
  sameSite?: "Lax" | "Strict" | "None";
}

const DEFAULT_MAX_AGE = 60 * 60 * 24 * 365;

export function setCookie(name: string, value: string, options: CookieOptions = {}) {
  const path = options.path ?? "/";
  const maxAge = options.maxAge ?? DEFAULT_MAX_AGE;
  const sameSite = options.sameSite ?? "Lax";
  const secure = typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";

  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=${path}; SameSite=${sameSite}${secure}`;
}

export function getCookie(name: string) {
  const prefix = `${name}=`;
  const match = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(prefix));

  if (!match) {
    return null;
  }

  return decodeURIComponent(match.slice(prefix.length));
}

export function setJsonCookie(name: string, value: unknown, options?: CookieOptions) {
  setCookie(name, JSON.stringify(value), options);
}

export function getJsonCookie<T>(name: string, fallback: T): T {
  const raw = getCookie(name);
  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
