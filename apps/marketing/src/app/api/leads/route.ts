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

export async function POST(request: Request) {
  const base = apiBase();
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    // Newsletter sign-ups only collect an email, but the lead schema requires
    // a name. Derive one here so those submissions are not rejected.
    const localPart = email.split("@")[0] || "";
    const name =
      typeof body?.name === "string" && body.name.trim().length >= 2
        ? body.name.trim()
        : localPart.length >= 2
          ? localPart
          : "HotelOS subscriber";
    const res = await fetch(`${base.replace(/\/$/, "")}/api/v1/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...body,
        name,
        // Callers may send "newsletter" or "contact"; default to marketing.
        source: body?.source || "marketing",
      }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return Response.json(data, { status: res.status });
  } catch {
    return Response.json(
      { success: false, message: "Unable to submit request right now." },
      { status: 502 },
    );
  }
}
