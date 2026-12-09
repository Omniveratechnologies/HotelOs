import CtaBanner from "@/components/marketing/CtaBanner";
import { ROUTES, checkoutPlanUrl } from "@/data/siteContent";

const PERKS = [
  { icon: "zap", label: "Quick Setup" },
  { icon: "monitor", label: "Personalized Demo" },
  { icon: "headset", label: "24/7 Support" },
];

export interface CTAProps {
  backgroundSrc?: string;
}

export default function CTA({ backgroundSrc }: CTAProps) {
  return (
    <CtaBanner
      theme="gold"
      title="Ready to Transform Your Business?"
      description="Get a personalized demo and see how HotelOS can help you grow."
      primaryCta={{ label: "See Plans", to: ROUTES.pricing }}
      secondaryCta={{
        label: "Buy Now",
        to: checkoutPlanUrl("HOTELOS_PMS_STARTER"),
      }}
      perks={PERKS}
      backgroundSrc={backgroundSrc}
      backgroundLabel="Hotel background"
    />
  );
}
