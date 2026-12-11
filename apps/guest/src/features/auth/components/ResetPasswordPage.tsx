import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { API_BASE_URL } from "@/config/api";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token =
    searchParams.get("token") || searchParams.get("selectionToken") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!token) {
      setError("Reset token is missing or invalid.");
      return;
    }
    if (password.length < 8 || password !== confirmPassword) {
      setError(
        password !== confirmPassword
          ? "Passwords do not match."
          : "Password must be at least 8 characters.",
      );
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to reset password.");
      }
      setSuccess("Password reset successfully. Redirecting to login…");
      setTimeout(() => navigate("/", { replace: true }), 1800);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to reset password.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="bg-background flex min-h-screen items-center justify-center p-6">
      <div className="border-border bg-card w-full max-w-md rounded-2xl border p-8 shadow-sm">
        <h1 className="font-display text-2xl font-bold">
          Reset Guest Password
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Choose a new password for your guest portal account.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              New Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="border-border bg-background w-full rounded-xl border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              className="border-border bg-background w-full rounded-xl border px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-primary text-primary-foreground w-full cursor-pointer rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Updating…" : "Reset Password"}
          </button>
        </form>

        <div className="mt-5 text-center text-xs">
          <Link to="/" className="text-primary font-semibold hover:underline">
            Back to Guest Sign In
          </Link>
        </div>
      </div>
    </main>
  );
}
