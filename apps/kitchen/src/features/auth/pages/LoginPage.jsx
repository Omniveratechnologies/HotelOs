import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Button, Input, TwoFactorChallenge } from "@hotelos/ui/components";
import { login } from "@hotelos/api";

import RecoveryModal from "../components/RecoveryModal.jsx";

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(null);

  const from = location.state?.from?.pathname || "/";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await login({
        username,
        password,
        expectedRole: "KITCHEN",
      });

      if (result?.requires2FA) {
        setChallenge(result);
        return;
      }

      navigate(from, { replace: true });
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
          expectedRole="KITCHEN"
          onSuccess={() => navigate(from, { replace: true })}
          onCancel={() => setChallenge(null)}
        />
      </div>
    );
  }

  return (
    <div className="bg-background-50 relative flex min-h-screen items-center justify-center px-6">
      <Link
        to="/login"
        className="absolute top-8 left-8 flex items-center gap-2.5"
      >
        <span className="bg-brand-900 flex h-9 w-9 items-center justify-center rounded-full">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 21V9l8-5 8 5v12"
              stroke="var(--color-surface-50)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M9 21v-6h6v6"
              stroke="var(--color-primary-400)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="font-display text-brand-900 text-xl font-semibold">
          Hotel<span className="text-primary-400">OS</span>
        </span>
      </Link>

      <div className="w-full max-w-sm rounded-2xl border border-gray-100 bg-white px-8 py-10 shadow-lg">
        <h1 className="font-display text-brand-900 mb-1 text-3xl font-semibold">
          Hello Kitchen.
        </h1>
        <p className="text-brand-900/60 mb-8">Welcome back.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Username"
            name="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            autoComplete="username"
          />
          <Input
            label="Password"
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
          />

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700"
            >
              {error}
            </p>
          )}

          <Button type="submit" loading={loading} className="w-full">
            Login
          </Button>
        </form>

        <div className="mt-5 flex justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={() => setRecoveryMode("username")}
            className="text-primary-600 hover:underline"
          >
            Forgot username?
          </button>
          <button
            type="button"
            onClick={() => setRecoveryMode("password")}
            className="text-primary-600 hover:underline"
          >
            Forgot password?
          </button>
        </div>
      </div>

      {recoveryMode && (
        <RecoveryModal
          mode={recoveryMode}
          onClose={() => setRecoveryMode(null)}
        />
      )}
    </div>
  );
}
