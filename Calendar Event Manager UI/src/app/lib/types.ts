export interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  description: string;
  color: string;
  attended?: boolean | null;
}

export interface SessionUser {
  id: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export interface AuthResponse {
  token: string;
  user: SessionUser;
}

export interface SignInChallengeResponse {
  challengeToken: string;
  verificationCode: string;
  securityQuestion: string;
  expiresInSeconds: number;
}

export interface PasswordResetResponse {
  resetToken: string;
}

export interface EventGeneratorRequest {
  batchSize?: number;
  intervalMs?: number;
}

export interface EventGeneratorStatusResponse {
  running: boolean;
  batchSize: number;
  intervalMs: number;
}

export interface StatisticsResponse {
  totalEvents: number;
  attendedEvents: number;
  missedEvents: number;
  upcomingEvents: number;
  pastEvents: number;
  attendanceRate: number;
  monthlyData: Array<{
    month: string;
    total: number;
    attended: number;
    missed: number;
  }>;
  timeDistribution: Array<{
    name: string;
    value: number;
  }>;
  attendanceData: Array<{
    name: string;
    value: number;
  }>;
  monthlyTableData: Array<{
    month: string;
    total: number;
    attended: number;
    missed: number;
    rate: number;
  }>;
  recentEvents: Event[];
  upcomingEventsList: Event[];
}

export interface ChatMessage {
  id: string;
  userId: string;
  username: string;
  content: string;
  sentAt: string;
}
