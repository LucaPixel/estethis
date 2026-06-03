import { getCookie, getJsonCookie, setCookie, setJsonCookie } from "./cookies";

export type PreferredPage = "/dashboard" | "/statistics";

export interface ActivitySnapshot {
  preferredPage: PreferredPage;
  lastRoute: string;
  lastAction: string;
  lastVisitedAt: string;
  routeVisits: Record<string, number>;
}

const ACTIVITY_EVENT = "mycalendar-activity-changed";
const PREFERRED_PAGE_COOKIE = "mycalendar_preferred_page";
const LAST_ROUTE_COOKIE = "mycalendar_last_route";
const LAST_ACTION_COOKIE = "mycalendar_last_action";
const LAST_VISITED_AT_COOKIE = "mycalendar_last_visited_at";
const ROUTE_VISITS_COOKIE = "mycalendar_route_visits";

function notifyActivityChange() {
  window.dispatchEvent(new Event(ACTIVITY_EVENT));
}

function normalizePreferredPage(value: string | null): PreferredPage {
  return value === "/statistics" ? "/statistics" : "/dashboard";
}

export function getPreferredPage(): PreferredPage {
  return normalizePreferredPage(getCookie(PREFERRED_PAGE_COOKIE));
}

export function setPreferredPage(page: PreferredPage) {
  setCookie(PREFERRED_PAGE_COOKIE, page);
  recordAction(`preferred_start:${page}`);
}

export function recordRouteVisit(pathname: string) {
  const routeVisits = getJsonCookie<Record<string, number>>(ROUTE_VISITS_COOKIE, {});
  const nextRouteVisits = {
    ...routeVisits,
    [pathname]: (routeVisits[pathname] ?? 0) + 1,
  };
  const visitedAt = new Date().toISOString();

  setCookie(LAST_ROUTE_COOKIE, pathname);
  setCookie(LAST_VISITED_AT_COOKIE, visitedAt);
  setJsonCookie(ROUTE_VISITS_COOKIE, nextRouteVisits);
  notifyActivityChange();
}

export function recordAction(action: string) {
  const visitedAt = new Date().toISOString();
  setCookie(LAST_ACTION_COOKIE, action);
  setCookie(LAST_VISITED_AT_COOKIE, visitedAt);
  notifyActivityChange();
}

export function getActivitySnapshot(): ActivitySnapshot {
  return {
    preferredPage: getPreferredPage(),
    lastRoute: getCookie(LAST_ROUTE_COOKIE) ?? "/signin",
    lastAction: getCookie(LAST_ACTION_COOKIE) ?? "idle",
    lastVisitedAt: getCookie(LAST_VISITED_AT_COOKIE) ?? "",
    routeVisits: getJsonCookie<Record<string, number>>(ROUTE_VISITS_COOKIE, {}),
  };
}

export function subscribeToActivityChanges(callback: () => void) {
  window.addEventListener(ACTIVITY_EVENT, callback);
  return () => window.removeEventListener(ACTIVITY_EVENT, callback);
}
