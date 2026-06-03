import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, ChevronLeft, LogOut, User, TrendingUp, CheckCircle2, XCircle, Clock } from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import PreferencePanel from "../components/PreferencePanel";
import { useActivityPreferences } from "../hooks/useActivityPreferences";
import { recordAction } from "../lib/activity";
import { getStatistics, logout } from "../lib/api";
import { clearSession, getSession } from "../lib/session";
import type { StatisticsResponse } from "../lib/types";

export default function Statistics() {
  const navigate = useNavigate();
  const session = useMemo(() => getSession(), []);
  const [stats, setStats] = useState<StatisticsResponse | null>(null);
  const [error, setError] = useState("");
  const { snapshot, updatePreferredPage } = useActivityPreferences();

  useEffect(() => {
    if (!session) {
      navigate("/signin");
      return;
    }

    recordAction("opened_statistics_page");

    getStatistics(session.token)
      .then(setStats)
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to load statistics.");
        clearSession();
        navigate("/signin");
      });
  }, [navigate, session]);

  const handleLogout = () => {
    recordAction("logged_out");
    if (session) {
      void logout(session.token).catch(() => undefined);
    }
    clearSession();
    navigate("/signin");
  };

  const handleBackToDashboard = () => {
    recordAction("opened_dashboard");
    navigate("/dashboard");
  };

  const COLORS = {
    primary: '#4F7DF3',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
  };

  const PIE_COLORS = [COLORS.success, COLORS.danger];

  if (!stats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        {error || "Loading statistics..."}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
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

            {/* Back Button */}
            <button
              onClick={handleBackToDashboard}
              className="flex items-center justify-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors sm:justify-start"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to Calendar
            </button>
          </div>

          {/* User Actions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_auto] sm:items-center">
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
      <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Page Title */}
          <div>
            <h2 className="mb-2 text-2xl sm:text-3xl">Monthly Statistics</h2>
            <p className="text-muted-foreground">
              Overview of your calendar appointments and attendance
            </p>
          </div>

          <PreferencePanel
            preferredPage={snapshot.preferredPage}
            lastRoute={snapshot.lastRoute}
            lastAction={snapshot.lastAction}
            lastVisitedAt={snapshot.lastVisitedAt}
            routeVisits={snapshot.routeVisits}
            onPreferredPageChange={updatePreferredPage}
          />

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-muted-foreground text-sm">Total Events</span>
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
              </div>
              <div className="text-3xl mb-1">{stats.totalEvents}</div>
              <p className="text-xs text-muted-foreground">
                {stats.upcomingEvents} upcoming
              </p>
            </div>

            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-muted-foreground text-sm">Attended</span>
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                </div>
              </div>
              <div className="text-3xl mb-1">{stats.attendedEvents}</div>
              <p className="text-xs text-muted-foreground">
                {stats.attendanceRate}% attendance rate
              </p>
            </div>

            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-muted-foreground text-sm">Missed</span>
                <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-500" />
                </div>
              </div>
              <div className="text-3xl mb-1">{stats.missedEvents}</div>
              <p className="text-xs text-muted-foreground">
                {stats.totalEvents > 0 ? Math.round((stats.missedEvents / stats.totalEvents) * 100) : 0}% missed rate
              </p>
            </div>

            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-muted-foreground text-sm">This Month</span>
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-amber-500" />
                </div>
              </div>
              <div className="text-3xl mb-1">
                {stats.monthlyData[stats.monthlyData.length - 1]?.total || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                events scheduled
              </p>
            </div>
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Trend Chart */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <h3 className="text-lg mb-4">Monthly Appointments Trend</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={stats.monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" stroke="#6b7280" />
                  <YAxis stroke="#6b7280" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke={COLORS.primary}
                    strokeWidth={2}
                    name="Total Events"
                  />
                  <Line
                    type="monotone"
                    dataKey="attended"
                    stroke={COLORS.success}
                    strokeWidth={2}
                    name="Attended"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Attendance Pie Chart */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <h3 className="text-lg mb-4">Attendance Overview</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={stats.attendanceData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {stats.attendanceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Attendance Bar Chart */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <h3 className="text-lg mb-4">Monthly Attendance Breakdown</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stats.monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" stroke="#6b7280" />
                  <YAxis stroke="#6b7280" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="attended" fill={COLORS.success} name="Attended" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="missed" fill={COLORS.danger} name="Missed" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Time Distribution Chart */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <h3 className="text-lg mb-4">Events by Time of Day</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stats.timeDistribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" stroke="#6b7280" />
                  <YAxis dataKey="name" type="category" stroke="#6b7280" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="value" fill={COLORS.primary} name="Events" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Monthly Summary Table */}
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
            <h3 className="text-lg mb-4">Monthly Summary</h3>
            <div className="overflow-x-auto -mx-2 px-2 sm:mx-0 sm:px-0">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Month</th>
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Total Events</th>
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Attended</th>
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Missed</th>
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Attendance Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.monthlyTableData.map((row, index) => (
                    <tr key={index} className="border-b border-border hover:bg-accent/50 transition-colors">
                      <td className="px-4 py-3">{row.month}</td>
                      <td className="px-4 py-3">{row.total}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-600">
                          {row.attended}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-500/10 text-red-600">
                          {row.missed}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[100px]">
                            <div
                              className="bg-primary h-2 rounded-full transition-all"
                              style={{ width: `${row.rate}%` }}
                            ></div>
                          </div>
                          <span className="text-sm">{row.rate}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Events Table */}
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
            <h3 className="text-lg mb-4">Recent Events</h3>
            <div className="overflow-x-auto -mx-2 px-2 sm:mx-0 sm:px-0">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Date</th>
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Title</th>
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Time</th>
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentEvents.map((event, index) => (
                    <tr key={index} className="border-b border-border hover:bg-accent/50 transition-colors">
                      <td className="px-4 py-3">{new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: event.color }}></div>
                          <span>{event.title}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{event.time}</td>
                      <td className="px-4 py-3">
                        {event.attended === true ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-600">
                            <CheckCircle2 className="w-4 h-4" />
                            Attended
                          </span>
                        ) : event.attended === false ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-500/10 text-red-600">
                            <XCircle className="w-4 h-4" />
                            Missed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/10 text-amber-600">
                            <Clock className="w-4 h-4" />
                            Scheduled
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Upcoming Events Table */}
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
            <h3 className="text-lg mb-4">Upcoming Events</h3>
            <div className="overflow-x-auto -mx-2 px-2 sm:mx-0 sm:px-0">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Date</th>
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Title</th>
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Time</th>
                    <th className="px-4 py-3 text-left text-sm text-muted-foreground">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.upcomingEventsList.length > 0 ? (
                    stats.upcomingEventsList.map((event, index) => (
                      <tr key={index} className="border-b border-border hover:bg-accent/50 transition-colors">
                        <td className="px-4 py-3">{new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: event.color }}></div>
                            <span>{event.title}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{event.time}</td>
                        <td className="px-4 py-3 text-muted-foreground text-sm">{event.description}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                        No upcoming events scheduled
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
