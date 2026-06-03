import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { recordRouteVisit } from "../lib/activity";
import { clearSession, getSession, isSessionIdleExpired, recordSessionActivity } from "../lib/session";

export default function ActivityShell() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    recordRouteVisit(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    const publicRoute = location.pathname === "/" || location.pathname === "/signin" || location.pathname === "/signup";
    if (isSessionIdleExpired() && !publicRoute) {
      clearSession();
      navigate("/signin");
      return;
    }
    if (getSession()) {
      recordSessionActivity();
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    const events = ["click", "keydown", "mousemove", "touchstart"];
    const handleActivity = () => {
      if (getSession()) {
        recordSessionActivity();
      }
    };
    for (const event of events) {
      window.addEventListener(event, handleActivity);
    }
    return () => {
      for (const event of events) {
        window.removeEventListener(event, handleActivity);
      }
    };
  }, []);

  return <Outlet />;
}
