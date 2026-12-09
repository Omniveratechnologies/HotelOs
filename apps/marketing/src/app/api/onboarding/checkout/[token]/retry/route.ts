import { proxyOnboarding } from "../../../_proxy";

export async function POST(
  _request: Request,
  context: RouteContext<"/api/onboarding/checkout/[token]/retry">,
) {
  const { token } = await context.params;
  return proxyOnboarding(
    `/api/v1/onboarding/checkout/${encodeURIComponent(token)}/retry`,
    { method: "POST", body: {} },
  );
}
