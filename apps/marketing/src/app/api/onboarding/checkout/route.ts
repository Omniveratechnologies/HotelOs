import { proxyOnboarding } from "../_proxy";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return Response.json(
      { message: "Invalid checkout request." },
      { status: 400 },
    );
  }
  return proxyOnboarding("/api/v1/onboarding/checkout", {
    method: "POST",
    body,
  });
}
