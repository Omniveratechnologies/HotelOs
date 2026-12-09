import type {
  ComparisonColumn,
  ComparisonRow,
  FaqItem,
} from "../_types/pricingTypes";

export const DEFAULT_IMAGES = {
  hero: "",
  nexusPos: "",
  nexusPms: "",
};

export const HERO_BADGES = [
  {
    icon: "layers" as const,
    label: "HotelOS (Software)\n& Nexus (With Devices)",
  },
  { icon: "checkCircle" as const, label: "Save 20% on\nAnnual PMS Billing" },
  { icon: "headset" as const, label: "Secured by\nCashfree PG" },
];

export const PMS_TIERS = [
  {
    code: "HOTELOS_PMS_STARTER",
    name: "Starter Plan",
    monthlyPrice: 4999,
    annualDiscountPercent: 20,
    roomLimit: "Up to 25 rooms",
    devices: "Without Devices",
    suitableFor: "Small hotels, homestays and boutique stays.",
    recommendedFor:
      "Small hotels looking for an affordable hotel management solution with essential operational features.",
    badge: "",
    features: [
      "Reservations & Booking Management",
      "Check-in / Check-out Management",
      "Room & Rate Management",
      "Guest Database (CRM)",
      "Billing & Invoicing (PMS)",
      "Basic Reports",
    ],
  },
  {
    code: "HOTELOS_PMS_GROWTH",
    name: "Growth Plan",
    monthlyPrice: 7999,
    annualDiscountPercent: 20,
    roomLimit: "Up to 100 rooms",
    devices: "Without Devices",
    suitableFor:
      "Growing hotels, multi-property operators and restaurants requiring hotel integration.",
    recommendedFor:
      "Hotels expanding their operations and requiring advanced reporting, housekeeping and integration capabilities.",
    badge: "Most Popular",
    features: [
      "All Starter Plan Features",
      "Housekeeping & Maintenance",
      "POS / Restaurant Integration",
      "Channel Manager (OTA Sync)",
      "Advanced Reports & Analytics",
      "Multi-user Access (Role-based)",
    ],
  },
  {
    code: "HOTELOS_PMS_ENTERPRISE",
    name: "Enterprise Plan",
    monthlyPrice: 14999,
    annualDiscountPercent: 20,
    roomLimit: "Unlimited rooms",
    devices: "Without Devices",
    suitableFor:
      "Large hotels, hotel groups and businesses with custom requirements.",
    recommendedFor:
      "Large-scale hotel operations, multiple properties and businesses requiring advanced customization.",
    badge: "Unlimited",
    features: [
      "All Growth Plan Features",
      "Unlimited Rooms",
      "Multi-Property Management",
      "Advanced Revenue & Yield Management",
      "Custom Integrations (POS, ERP, etc.)",
      "Dedicated Account Manager",
      "Priority Support (SLA)",
    ],
  },
];

export const POS_FEATURES = [
  "Billing & Orders (Dine-in, Takeaway, Delivery)",
  "Menu Management",
  "Table Management & KOT",
  "Inventory Management",
  "Customer Management",
  "Reports & Analytics",
  "Online Ordering Integration",
  "Payment Integrations (Cashfree / Razorpay)",
  "Staff Management",
  "24/7 Support",
];

export const CUSTOM_POINTS = [
  "Devices included as part of your agreed package",
  "Tailored hardware & software configuration",
  "Custom integrations & multi-location support",
  "Dedicated onboarding, warranty & SLA support",
];

export const COMPARISON_COLUMNS: ComparisonColumn[] = [
  { title: "HotelOS PMS", note: "(Fixed)", kind: "fixed" },
  { title: "HotelOS POS", note: "(Fixed)", kind: "fixed" },
  { title: "Nexus PMS", note: "(With Devices)", kind: "custom" },
  { title: "Nexus POS", note: "(With Devices)", kind: "custom" },
];

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    label: "Business Type",
    values: ["Hotel", "Restaurant", "Hotel", "Restaurant"],
  },
  {
    label: "Pricing",
    values: [
      "Fixed (₹4,999–₹14,999/mo)",
      "Fixed (₹2,999/outlet/mo)",
      "Custom Quote",
      "Custom Quote",
    ],
  },
  {
    label: "Devices Included",
    values: [false, false, true, true],
  },
  {
    label: "Custom Integrations",
    values: ["Plan-dependent", "Plan-dependent", true, true],
  },
  {
    label: "Multiple Locations",
    values: ["Enterprise", "Custom requirements", true, true],
  },
  {
    label: "Onboarding Support",
    values: ["Yes", "Yes", "Dedicated", "Dedicated"],
  },
];

export const COMMERCIAL_RULES = [
  "All standard HotelOS plans (PMS Starter, Growth, Enterprise & HotelOS POS) are software-only subscriptions without physical devices.",
  "Nexus PMS and Nexus POS are custom-priced packages that include agreed hardware devices, warranty, installation and replacement terms.",
  "Third-party service charges (SMS, WhatsApp, payment gateway, OTA services) and applicable taxes (GST) are billed/clarified separately.",
  "Platform subscription checkouts are processed securely via Cashfree Payment Gateway.",
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "What is the core difference between HotelOS and Nexus?",
    answer:
      "HotelOS is our fixed-price software subscription family without physical devices (use your own compatible hardware). Nexus is our custom-priced complete package that includes software, agreed hardware devices, custom integrations, and dedicated onboarding.",
  },
  {
    question: "How does annual billing work for HotelOS PMS?",
    answer:
      "Annual billing on HotelOS PMS plans includes a 20% discount: Starter is ₹47,990.40/year, Growth is ₹76,790.40/year, and Enterprise is ₹1,43,990.40/year (excluding applicable taxes).",
  },
  {
    question: "Can I combine HotelOS PMS and HotelOS POS?",
    answer:
      "Yes! For example, PMS Starter (₹4,999) + 1 POS Outlet (₹2,999) is ₹7,998/month; PMS Growth + 1 POS Outlet is ₹10,998/month; PMS Enterprise + 1 POS Outlet is ₹17,998/month. All totals exclude GST, which is added on the invoice at checkout.",
  },
  {
    question: "Can I buy a HotelOS plan online without talking to sales?",
    answer:
      "Yes. All fixed-price HotelOS plans (PMS Starter, Growth, Enterprise and HotelOS POS) support self-serve checkout — choose your plans, add your property details and pay securely through Cashfree. Custom-priced Nexus packages with devices still require a sales conversation, so those CTAs go to Contact Us.",
  },
  {
    question: "Which payment gateways are supported?",
    answer:
      "Self-serve subscription billing is processed securely by Cashfree Payment Gateway (UPI, cards, net banking and wallets). For your own property's guest food orders and dining bills, you can configure either Cashfree or Razorpay in your property settings.",
  },
  {
    question: "Do HotelOS subscriptions renew automatically?",
    answer:
      "No. Self-serve checkout is prepaid via Cashfree and never auto-renews — we will not charge your card again. When your monthly or annual term ends, renew manually from your account. Each plan carries its own post-expiry grace days (standard HotelOS plans include 7 days; the exact count for your plan is shown in your plan details and invoice). During grace you can still access the system to renew without losing data; after that window, access pauses until renewal.",
  },
  {
    question: "What devices are included in Nexus packages?",
    answer:
      "Nexus PMS can include Front Desk Workstations, Monitors, Printers, Housekeeping Tablets, and Network Equipment. Nexus POS can include POS Terminals/Touchscreens, Receipt Printers, Kitchen Printers/KDS, Cash Drawers, and Network Equipment.",
  },
];
