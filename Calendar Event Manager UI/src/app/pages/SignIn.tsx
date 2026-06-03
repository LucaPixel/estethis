import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Calendar } from "lucide-react";
import { getPreferredPage, recordAction } from "../lib/activity";
import { requestPasswordReset, resetPassword, signIn, verifySignIn } from "../lib/api";
import { saveSession } from "../lib/session";
import type { SignInChallengeResponse } from "../lib/types";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState<SignInChallengeResponse | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const nextChallenge = await signIn(email, password);
      setChallenge(nextChallenge);
      setVerificationCode(nextChallenge.verificationCode);
      setSecurityAnswer("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setError("");
    setIsSubmitting(true);

    try {
      const session = await verifySignIn(challenge.challengeToken, verificationCode, securityAnswer);
      saveSession(session);
      recordAction("signed_in");
      navigate(getPreferredPage());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to verify sign in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setRecoveryMessage("");
    setIsSubmitting(true);

    try {
      const response = await requestPasswordReset(resetEmail);
      setResetToken(response.resetToken);
      setRecoveryMessage(response.resetToken ? "Reset token generated." : "If the email exists, a reset token was generated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to request password reset.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setRecoveryMessage("");
    setIsSubmitting(true);

    try {
      await resetPassword(resetToken, newPassword);
      setRecoveryMessage("Password changed. Sign in with the new password.");
      setShowRecovery(false);
      setPassword("");
      setChallenge(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reset password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Calendar className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl text-foreground">MyCalendar</h1>
        </div>

        {/* Sign In Card */}
        <div className="bg-card rounded-2xl shadow-lg p-8">
          <h2 className="text-xl mb-6 text-center text-card-foreground">
            Sign In
          </h2>

          {!challenge && !showRecovery && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Input */}
            <div>
              <label htmlFor="email" className="block mb-2 text-sm text-card-foreground">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-4 py-3 bg-input-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              />
            </div>

            {/* Password Input */}
            <div>
              <label htmlFor="password" className="block mb-2 text-sm text-card-foreground">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 bg-input-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              />
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-primary text-white rounded-xl hover:opacity-90 transition-all mt-6"
            >
              {isSubmitting ? "Signing In..." : "Sign In"}
            </button>
          </form>
          )}

          {challenge && !showRecovery && (
            <form onSubmit={handleVerify} className="space-y-4">
              <p className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
                Verification code: {challenge.verificationCode}
              </p>
              <div>
                <label htmlFor="verificationCode" className="block mb-2 text-sm text-card-foreground">
                  Verification Code
                </label>
                <input
                  id="verificationCode"
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                />
              </div>
              <div>
                <label htmlFor="securityAnswer" className="block mb-2 text-sm text-card-foreground">
                  {challenge.securityQuestion}
                </label>
                <input
                  id="securityAnswer"
                  type="text"
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                  placeholder="calendar"
                  required
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                />
              </div>
              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-primary text-white rounded-xl hover:opacity-90 transition-all mt-6"
              >
                {isSubmitting ? "Verifying..." : "Verify And Sign In"}
              </button>
              <button
                type="button"
                onClick={() => setChallenge(null)}
                className="w-full py-3 border border-border rounded-xl hover:bg-accent transition-all"
              >
                Back
              </button>
            </form>
          )}

          {showRecovery && (
            <div className="space-y-4">
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div>
                  <label htmlFor="resetEmail" className="block mb-2 text-sm text-card-foreground">
                    Account Email
                  </label>
                  <input
                    id="resetEmail"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-input-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-primary text-white rounded-xl hover:opacity-90 transition-all"
                >
                  Generate Reset Token
                </button>
              </form>

              {resetToken && (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <p className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground break-all">
                    Reset token: {resetToken}
                  </p>
                  <div>
                    <label htmlFor="newPassword" className="block mb-2 text-sm text-card-foreground">
                      New Password
                    </label>
                    <input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      className="w-full px-4 py-3 bg-input-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-primary text-white rounded-xl hover:opacity-90 transition-all"
                  >
                    Change Password
                  </button>
                </form>
              )}

              {error && <p className="text-sm text-destructive">{error}</p>}
              <button
                type="button"
                onClick={() => setShowRecovery(false)}
                className="w-full py-3 border border-border rounded-xl hover:bg-accent transition-all"
              >
                Back to Sign In
              </button>
            </div>
          )}

          {recoveryMessage && !showRecovery && (
            <p className="mt-4 text-sm text-muted-foreground">{recoveryMessage}</p>
          )}

          {/* Sign Up Link */}
          <p className="text-center mt-6 text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/signup" className="text-primary hover:underline">
              Sign Up
            </Link>
          </p>
          {!showRecovery && (
            <button
              type="button"
              onClick={() => {
                setShowRecovery(true);
                setChallenge(null);
                setResetEmail(email);
                setError("");
              }}
              className="mt-3 w-full text-center text-sm text-primary hover:underline"
            >
              Forgot password?
            </button>
          )}
          <p className="text-center mt-4 text-xs text-muted-foreground">
            Demo account: demo@mycalendar.app / password123 / recovery word calendar
          </p>
        </div>
      </div>
    </div>
  );
}
