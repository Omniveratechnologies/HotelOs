import { Circle as FaArrowDown, Download as FiDownload } from "lucide-react";
import { useEffect, useState } from "react";

import API_BASE_URL from "@/config/api.js";

import Navbar from "@/components/ui/Navbar.jsx";
import Sidebar from "@/components/hamburger/SideBar.jsx";
import StockOut from "../components/stock/StockOut.jsx";

import {
  fetchUsageHistory,
  generateUsageReportPDF,
} from "../utils/stockOutUsageUtils.js";

const StockOutUsage = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [navbarSearchTerm, setNavbarSearchTerm] = useState("");
  const [usageHistory, setUsageHistory] = useState([]);

  useEffect(() => {
    const loadUsageHistory = async () => {
      try {
        const data = await fetchUsageHistory(API_BASE_URL);
        setUsageHistory(data);
      } catch (error) {
        console.error("Failed to fetch usage history:", error);
      }
    };

    loadUsageHistory();
  }, []);

  const handleViewUsageReport = () => {
    generateUsageReportPDF(usageHistory);
  };

  return (
    <div className="bg-background-50 text-brand-900 relative h-screen overflow-hidden">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />

      <div className="h-full overflow-y-auto transition-[margin] duration-300 ease-in-out">
        <Navbar
          icon={<FaArrowDown />}
          iconColor="text-red-500"
          bgColor="bg-rose-600/10"
          title="Stock Out/Usage"
          subtitle="Record ingredients and supplies used from inventory."
          breadcrumb="Inventory → Stock Out"
          showPageHeading
          placeholder="Search ingredients, suppliers, categories..."
          pageAction={
            <button
              type="button"
              onClick={handleViewUsageReport}
              className="text-brand-900 flex items-center gap-2 rounded-lg border border-slate-400/30 bg-slate-400/10 px-4 py-2 text-sm font-semibold transition hover:bg-slate-400 hover:text-white"
            >
              <FiDownload size={14} />
              View Usage Report
            </button>
          }
          isMenuOpen={isMenuOpen}
          setIsMenuOpen={setIsMenuOpen}
          navbarSearchTerm={navbarSearchTerm}
          setNavbarSearchTerm={setNavbarSearchTerm}
        />

        <main className="mt-3 p-3 sm:p-4 lg:p-6">
          <StockOut />
        </main>
      </div>
    </div>
  );
};

export default StockOutUsage;
