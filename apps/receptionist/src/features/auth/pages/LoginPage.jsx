import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import RecoveryModal from "../components/RecoveryModal.jsx";
import { Input, TwoFactorChallenge } from "@hotelos/ui/components";
import { isAuthenticated, login } from "@hotelos/api";

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await login({
        username,
        password,
        expectedRole: "RECEPTIONIST",
      });

      if (res?.requires2FA) {
        setChallenge(res);
        return;
      }

      setSuccess("Login successful. Redirecting...");

      setTimeout(() => {
        const from = location.state?.from?.pathname || "/";

        navigate(from, { replace: true });
      }, 500);
    } catch (err) {
      console.error("Login error:", err);
      setError(err.message || "Unable to login");
    } finally {
      setLoading(false);
    }
  }

  if (challenge) {
    return (
      <div className="bg-background-50 relative flex min-h-screen items-center justify-center px-6">
        <TwoFactorChallenge
          userId={challenge.userId}
          challengeToken={challenge.challengeToken}
          username={challenge.username}
          expectedRole="RECEPTIONIST"
          onSuccess={() => {
            const from = location.state?.from?.pathname || "/";
            navigate(from, { replace: true });
          }}
          onCancel={() => setChallenge(null)}
        />
      </div>
    );
  }

  if (isAuthenticated()) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="bg-background-50 relative flex min-h-screen items-center justify-center px-6">
      {/* Logo */}
      <div className="absolute top-8 left-8 flex items-center gap-2.5">
        <span className="bg-brand-900 flex h-9 w-9 items-center justify-center rounded-full">
          <svg
            viewBox="0 0 24 24"
            fill="var(--color-primary-400)"
            className="h-4 w-4"
          >
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
          </svg>
        </span>
        <span className="font-display text-brand-900 text-xl font-semibold tracking-wide">
          Hotel<span className="text-primary-400">OS</span>
        </span>
      </div>

      {/* Login Card */}
      <div className="border-brand-900/10 w-full max-w-sm rounded-2xl border bg-white px-8 py-10 shadow-xl">
        <h1 className="font-display text-brand-900 mb-1 text-3xl font-semibold">
          Hello Receptionist.
        </h1>
        <p className="text-brand-900/60 mb-8">Welcome back.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Username */}
          <Input
            id="username"
            name="username"
            label="Username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="your.username"
          />

          {/* Password */}
          <Input
            id="password"
            name="password"
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}

          {/* Login */}
          <button
            type="submit"
            disabled={loading}
            className="bg-brand-900 text-background-50 hover:bg-brand-800 mt-2 w-full rounded-xl px-5 py-3 font-medium transition-colors disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          {/* Recovery links */}
          <div className="flex items-center justify-between pt-1 text-sm">
            <button
              type="button"
              onClick={() => setRecoveryMode("username")}
              className="text-brand-900/70 hover:text-primary-500 transition-colors"
            >
              Forgot username?
            </button>

            <button
              type="button"
              onClick={() => setRecoveryMode("password")}
              className="text-brand-900/70 hover:text-primary-500 transition-colors"
            >
              Forgot password?
            </button>
          </div>
        </form>
      </div>

      {/* RECOVERY MODAL */}
      {recoveryMode && (
        <RecoveryModal
          mode={recoveryMode}
          onClose={() => setRecoveryMode(null)}
        />
      )}
    </div>
  );
}
