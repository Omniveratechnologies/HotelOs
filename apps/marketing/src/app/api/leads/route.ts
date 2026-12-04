export async function POST(request: Request) {
  const apiBase =
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5001";
  try {
    const body = await request.json();
    const res = await fetch(`${apiBase.replace(/\/$/, "")}/api/v1/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...body,
        source: "marketing",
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
