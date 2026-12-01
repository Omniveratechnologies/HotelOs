import { Header } from "@hotelos/ui/components";

const TITLES = {
  new: ["New Bill", "Create a bill, manage walk-in orders and room charges."],
  bills: ["All Bills", "View and manage every generated bill."],
  rooms: ["Room Charges", "Manage restaurant and room service charges."],
  payments: [
    "Payments",
    "Track collections, reconcile payments and transactions.",
  ],
  refunds: ["Refunds", "Manage refund requests and approval history."],
  kots: ["KOT History", "Track kitchen tickets, preparation time and status."],
  tax: [
    "Tax & Discounts",
    "Configure GST, discounts, coupons and service charges.",
  ],
  settings: [
    "Billing Settings",
    "Configure invoice, payment, tax and receipt preferences.",
  ],
};

/** Shared header wrapper for all billing sections. */
export default function BillingWorkspace({ section, children }) {
  const [title, description] = TITLES[section] || TITLES.bills;

  return (
    <div className="bg-background-50 min-h-screen">
      <Header pageTitle={title} pageDescription={description} />
      {children}
    </div>
  );
}
