import { proxyOnboarding } from "../../../_proxy";

export async function POST(
  request: Request,
  context: RouteContext<"/api/onboarding/checkout/[token]/verify">,
) {
  const { token } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body?.cfOrderId) {
    return Response.json(
      { message: "A gateway order id is required." },
      { status: 400 },
    );
  }
  return proxyOnboarding(
    `/api/v1/onboarding/checkout/${encodeURIComponent(token)}/verify`,
    { method: "POST", body: { cfOrderId: body.cfOrderId } },
  );
}
