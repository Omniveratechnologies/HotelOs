import { useLoaderData } from "react-router";
import BillingWorkspace from "../components/BillingWorkspace.jsx";
import NewBillPage from "./NewBillPage.jsx";
import AllBillsPage from "./AllBillsPage.jsx";
import RoomChargesPage from "./RoomChargesPage.jsx";
import PaymentsPage from "./PaymentsPage.jsx";
import RefundsPage from "./RefundsPage.jsx";
import KOTHistoryPage from "./KOTHistoryPage.jsx";
import TaxDiscountsPage from "./TaxDiscountsPage.jsx";
import BillingSettingsPage from "./BillingSettingsPage.jsx";

const SECTIONS = {
  new: NewBillPage,
  bills: AllBillsPage,
  rooms: RoomChargesPage,
  payments: PaymentsPage,
  refunds: RefundsPage,
  kots: KOTHistoryPage,
  tax: TaxDiscountsPage,
  settings: BillingSettingsPage,
};

export default function BillingRoute() {
  const { section } = useLoaderData() || {};
  const Page = SECTIONS[section] || AllBillsPage;

  return (
    <BillingWorkspace section={section}>
      <Page />
    </BillingWorkspace>
  );
}
