// Server-side proxy for the public plan catalog. Keeps the backend origin out
// of the browser bundle and avoids CORS/cross-origin failures in production.
// GET handlers run at request time under Cache Components; no `dynamic` flag.

function apiBase() {
  const base = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!base) {
    if (process.env.NODE_ENV === "production") {
      console.error(
        "API_URL / NEXT_PUBLIC_API_URL is not set — marketing proxy falling back to localhost. Set it in production.",
      );
    }
    return "http://localhost:5001";
  }
  return base;
}

export async function GET() {
  const base = apiBase();
  try {
    const res = await fetch(
      `${base.replace(/\/$/, "")}/api/v1/subscriptions/public-plans`,
      { headers: { Accept: "application/json" }, cache: "no-store" },
    );
    if (!res.ok) return Response.json({ plans: [] }, { status: 200 });
    const data = (await res.json()) as { plans?: unknown[] };
    return Response.json({ plans: data.plans || [] });
  } catch {
    // Static fallback is rendered by the pricing client when no plans arrive.
    return Response.json({ plans: [] });
  }
}
