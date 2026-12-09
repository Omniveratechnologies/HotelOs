export async function POST(request: Request) {
  const apiBase =
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5001";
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
    const res = await fetch(`${apiBase.replace(/\/$/, "")}/api/v1/leads`, {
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
