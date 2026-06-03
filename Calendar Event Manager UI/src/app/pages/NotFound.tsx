import { Link } from "react-router-dom";
import { Calendar } from "lucide-react";
import { getSession } from "../lib/session";

export default function NotFound() {
  const session = getSession();
  const target = session ? "/dashboard" : "/signin";

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card rounded-2xl shadow-lg p-8 text-center">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
          <Calendar className="h-7 w-7 text-white" />
        </div>
        <h1 className="mb-3 text-2xl text-card-foreground">Page not found</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          The address does not match an available MyCalendar page.
        </p>
        <Link
          to={target}
          className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-3 text-white transition-all hover:opacity-90"
        >
          Return to MyCalendar
        </Link>
      </div>
    </div>
  );
}
