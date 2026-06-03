import { createBrowserRouter } from "react-router-dom";
import ActivityShell from "./components/ActivityShell";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Dashboard from "./pages/Dashboard";
import Statistics from "./pages/Statistics";
import NotFound from "./pages/NotFound";

export const router = createBrowserRouter([
  {
    Component: ActivityShell,
    children: [
      {
        path: "/",
        Component: SignIn,
      },
      {
        path: "/signin",
        Component: SignIn,
      },
      {
        path: "/signup",
        Component: SignUp,
      },
      {
        path: "/dashboard",
        Component: Dashboard,
      },
      {
        path: "/statistics",
        Component: Statistics,
      },
      {
        path: "*",
        Component: NotFound,
      },
    ],
  },
]);
