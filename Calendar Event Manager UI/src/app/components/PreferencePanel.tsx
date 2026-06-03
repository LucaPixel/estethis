import type { PreferredPage } from "../lib/activity";

interface PreferencePanelProps {
  preferredPage: PreferredPage;
  lastRoute: string;
  lastAction: string;
  lastVisitedAt: string;
  routeVisits: Record<string, number>;
  onPreferredPageChange: (page: PreferredPage) => void;
}

function formatRoute(pathname: string) {
  if (pathname === "/statistics") {
    return "Statistics";
  }
  if (pathname === "/dashboard") {
    return "Dashboard";
  }
  if (pathname === "/signin") {
    return "Sign In";
  }
  return pathname.replace("/", "") || "Home";
}

export default function PreferencePanel({
  preferredPage,
  lastRoute,
  lastAction,
  lastVisitedAt,
  routeVisits,
  onPreferredPageChange,
}: PreferencePanelProps) {
  const formattedVisitedAt = lastVisitedAt
    ? new Date(lastVisitedAt).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "No activity yet";

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm text-card-foreground">Browser Activity</h3>
          <p className="text-xs text-muted-foreground">
            Cookies store your preferred landing page and recent interaction trail.
          </p>
        </div>
        <label className="text-xs text-muted-foreground" htmlFor="preferred-start-page">
          Preferred start page
        </label>
      </div>

      <div className="mt-3">
        <select
          id="preferred-start-page"
          value={preferredPage}
          onChange={(event) => onPreferredPageChange(event.target.value as PreferredPage)}
          className="w-full rounded-xl border border-border bg-input-background px-3 py-2 text-sm"
        >
          <option value="/dashboard">Dashboard</option>
          <option value="/statistics">Statistics</option>
        </select>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-accent/40 p-3">
          <dt className="text-xs text-muted-foreground">Last route</dt>
          <dd>{formatRoute(lastRoute)}</dd>
        </div>
        <div className="rounded-xl bg-accent/40 p-3">
          <dt className="text-xs text-muted-foreground">Last action</dt>
          <dd className="break-words">{lastAction}</dd>
        </div>
        <div className="rounded-xl bg-accent/40 p-3">
          <dt className="text-xs text-muted-foreground">Last seen</dt>
          <dd>{formattedVisitedAt}</dd>
        </div>
        <div className="rounded-xl bg-accent/40 p-3">
          <dt className="text-xs text-muted-foreground">Statistics visits</dt>
          <dd>{routeVisits["/statistics"] ?? 0}</dd>
        </div>
      </dl>
    </section>
  );
}
