// Shared server-side proxy helper for the onboarding/self-serve checkout API.
// Keeping the backend origin here means no backend URL is shipped to browsers.

function apiBase(): string {
  return (
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5001"
  ).replace(/\/$/, "");
}

interface ProxyOptions {
  method?: "GET" | "POST";
  body?: unknown;
}

export async function proxyOnboarding(
  path: string,
  options: ProxyOptions = {},
): Promise<Response> {
  const method = options.method ?? "GET";
  const hasBody = options.body !== undefined;

  try {
    const res = await fetch(`${apiBase()}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
      },
      body: hasBody ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return Response.json(
        data ?? {
          message: "The checkout service could not complete this request.",
        },
        { status: res.status },
      );
    }
    return Response.json(data ?? {}, { status: res.status });
  } catch {
    return Response.json(
      { message: "Checkout service is unavailable. Please try again shortly." },
      { status: 502 },
    );
  }
}
