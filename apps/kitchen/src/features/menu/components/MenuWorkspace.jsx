import { Header } from "@hotelos/ui/components";

const TITLES = {
  manage: [
    "Manage Menu",
    "Add, edit, enable/disable and manage all menu items.",
  ],
  categories: [
    "Categories",
    "Organize your menu structure with categories and sub-categories.",
  ],
  modifiers: [
    "Add-ons / Modifiers",
    "Create and manage modifier groups and options.",
  ],
  pricing: [
    "Pricing & Taxes",
    "Manage base pricing, GST, charges and discounts.",
  ],
  availability: [
    "Menu Availability",
    "Control when and where menu items are available.",
  ],
  upselling: [
    "Combinations & Upselling",
    "Create smart combinations, add-ons and offers.",
  ],
};

/** Shared header wrapper for all menu sections. Sidebar comes from KitchenLayout. */
export default function MenuWorkspace({ section, children }) {
  const [title, description] = TITLES[section] || TITLES.manage;

  return (
    <div className="bg-background-50 min-h-screen">
      <Header pageTitle={title} pageDescription={description} />
      {children}
    </div>
  );
}
