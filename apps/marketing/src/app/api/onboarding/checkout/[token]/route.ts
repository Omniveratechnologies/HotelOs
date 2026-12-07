import { proxyOnboarding } from "../../_proxy";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/onboarding/checkout/[token]">,
) {
  const { token } = await context.params;
  return proxyOnboarding(
    `/api/v1/onboarding/checkout/${encodeURIComponent(token)}`,
  );
}
