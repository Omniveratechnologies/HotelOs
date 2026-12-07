// Same-origin proxy for the public marketing video slots. Keeps the backend
// origin and any storage keys out of the browser bundle. GET handlers run at
// request time under Cache Components; no `dynamic` flag is needed.

export async function GET() {
  const apiBase =
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5001";

  try {
    const res = await fetch(
      `${apiBase.replace(/\/$/, "")}/api/v1/content/videos`,
      { headers: { Accept: "application/json" }, cache: "no-store" },
    );
    if (!res.ok) return Response.json({ videos: {} });
    const data = (await res.json()) as Record<string, unknown>;

    // The public contract is { videos: { home: { kind, src }, ... } }. Accept
    // the admin/settings shape too so a partially rolled-out backend still
    // renders video buttons correctly.
    const slots = (data?.videos ?? data?.settings ?? {}) as Record<
      string,
      {
        kind?: unknown;
        src?: unknown;
        resolved?: { kind?: unknown; src?: unknown };
      }
    >;
    const videos: Record<string, { kind: string | null; src: string | null }> =
      {};
    for (const slot of ["home", "pms", "pos", "fallback"]) {
      const entry = slots[slot] ?? {};
      const source = entry.kind !== undefined ? entry : (entry.resolved ?? {});
      const kind =
        typeof source.kind === "string" &&
        ["youtube", "vimeo", "mp4"].includes(source.kind)
          ? source.kind
          : null;
      const src =
        typeof source.src === "string" && source.src ? source.src : null;
      videos[slot] = { kind, src: kind && src ? src : null };
    }
    return Response.json({ videos });
  } catch {
    // No configured video: heroes simply hide the Watch Video button.
    return Response.json({ videos: {} });
  }
}
