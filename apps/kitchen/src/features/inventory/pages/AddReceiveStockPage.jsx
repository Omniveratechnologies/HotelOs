import { Package as FiPackage, Download as FiDownload } from "lucide-react";
import { useEffect, useState } from "react";

import API_BASE_URL from "@/config/api.js";

import Navbar from "@/components/ui/Navbar.jsx";
import Sidebar from "@/components/hamburger/SideBar.jsx";
import ReceiveStock from "../components/stock/ReceiveStock.jsx";

import {
  fetchPurchaseOrder,
  generatePurchaseOrderPDF,
} from "../utils/addReceivePurchaseOrderUtils.js";

const AddReceiveStock = ({ onClose: _onClose }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [navbarSearchTerm, setNavbarSearchTerm] = useState("");
  const [purchaseOrder, setPurchaseOrder] = useState([]);

  useEffect(() => {
    const loadPurchaseOrder = async () => {
      try {
        const data = await fetchPurchaseOrder(API_BASE_URL);
        setPurchaseOrder(data);
      } catch (error) {
        console.error("Failed to fetch purchase history:", error);
      }
    };

    loadPurchaseOrder();
  }, []);

  const handlePurchaseOrder = () => {
    generatePurchaseOrderPDF(purchaseOrder);
  };

  return (
    <div className="bg-background-50 text-brand-900 relative h-screen overflow-hidden">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />

      <div className="h-full overflow-y-auto transition-[margin] duration-300 ease-in-out">
        <Navbar
          icon={<FiPackage />}
          iconColor="text-primary-600"
          bgColor="bg-primary-500/10"
          title="Add/Receive Stock"
          subtitle="Record new stock received from the suppliers and update your inventory."
          isMenuOpen={isMenuOpen}
          breadcrumb="Inventory → Add/Receive Stock"
          placeholder="Search ingredients, suppliers, categories..."
          pageAction={
            <button
              type="button"
              onClick={handlePurchaseOrder}
              className="text-brand-900 flex items-center gap-2 rounded-lg border border-slate-400/30 bg-slate-400/10 px-4 py-2 text-xs font-semibold transition hover:bg-slate-400 hover:text-white"
            >
              <FiDownload size={14} />
              View Purchase Order
            </button>
          }
          showPageHeading
          setIsMenuOpen={setIsMenuOpen}
          navbarSearchTerm={navbarSearchTerm}
          setNavbarSearchTerm={setNavbarSearchTerm}
        />

        <main className="mt-3 p-3 sm:p-4 lg:p-6">
          <ReceiveStock />
        </main>
      </div>
    </div>
  );
};

export default AddReceiveStock;
