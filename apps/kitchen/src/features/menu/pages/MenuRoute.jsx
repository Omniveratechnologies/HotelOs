import { useLoaderData } from "react-router";
import MenuWorkspace from "../components/MenuWorkspace.jsx";
import ManageMenuPage from "./ManageMenuPage.jsx";
import CategoriesPage from "./CategoriesPage.jsx";
import AddOnsModifiersPage from "./AddOnsModifiersPage.jsx";
import PricingTaxesPage from "./PricingTaxesPage.jsx";
import MenuAvailabilityPage from "./MenuAvailabilityPage.jsx";
import UpsellingPage from "./UpsellingPage.jsx";

const SECTIONS = {
  manage: ManageMenuPage,
  categories: CategoriesPage,
  modifiers: AddOnsModifiersPage,
  pricing: PricingTaxesPage,
  availability: MenuAvailabilityPage,
  upselling: UpsellingPage,
};

export default function MenuRoute() {
  const { section } = useLoaderData() || {};
  const Page = SECTIONS[section] || ManageMenuPage;

  return (
    <MenuWorkspace section={section}>
      <Page />
    </MenuWorkspace>
  );
}
