import { Download as FiDownload, Plus as FiPlus } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import Navbar from "@/components/ui/Navbar.jsx";
import Sidebar from "@/components/hamburger/SideBar.jsx";
import { generateInventoryReport } from "../utils/inventoryReport.js";
import API_BASE_URL from "@/config/api.js";
import StockOverviewCards from "../components/stockOverview/StockOverviewCards.jsx";
import StockOverviewTabs from "../components/stockOverview/StockOverviewTabs.jsx";
import StockOverviewTable from "../components/stockOverview/StockOverviewTable.jsx";
import QuickActionsCard from "../components/stockOverview/QuickActionsCard.jsx";
import LowStockAlertsCard from "../components/stockOverview/LowStockAlertsCard.jsx";
import RecentActivitiesCard from "../components/stockOverview/RecentActivitiesCard.jsx";

const StockOverview = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [refreshKey] = useState(0);
  const [latestItems] = useState([]);

  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE_URL}/inventory/items/categories`)
      .then((res) => res.json())
      .then((data) => {
        const names = (data.data || [])
          .filter((c) => c.category !== "ALL")
          .map((c) => c.category);
        setCategories(names);
      })
      .catch((err) => console.error("Failed to load categories:", err));
  }, []);

  const navigate = useNavigate();

  const handleDownloadReport = () => {
    generateInventoryReport(latestItems);
  };

  return (
    <div className="bg-background-50 text-brand-900 relative h-screen overflow-hidden">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />

      <div className="h-full overflow-y-auto transition-[margin] duration-300 ease-in-out">
        <Navbar
          title="Inventory Management"
          subtitle="Track and manage all raw materials, ingredients and supplies for your restaurant."
          isMenuOpen={isMenuOpen}
          setIsMenuOpen={setIsMenuOpen}
          pageAction={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadReport}
                className="border-surface-200 text-surface-600 hover:border-surface-200 hover:text-brand-900 flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition"
              >
                <FiDownload size={14} />
                Download Report
              </button>

              <button
                type="button"
                onClick={() => navigate("/inventory/add-item")}
                className="hover:bg-white-400 bg-primary-500 flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold text-white transition"
              >
                <FiPlus size={15} />
                Add Item
              </button>
            </div>
          }
          placeholder="Search ingredients, suppliers, categories..."
          showPageHeading
        />

        <main className="space-y-4 p-3 sm:p-4 lg:p-6">
          <StockOverviewCards refreshKey={refreshKey} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
            <div className="min-w-0 space-y-4">
              <StockOverviewTabs
                activeCategory={activeCategory}
                onChange={setActiveCategory}
                categories={categories}
              />

              <StockOverviewTable
                activeCategory={activeCategory}
                refreshKey={refreshKey}
              />
            </div>

            <div className="w-full space-y-4">
              <QuickActionsCard />
              <LowStockAlertsCard refreshKey={refreshKey} />
              <RecentActivitiesCard refreshKey={refreshKey} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default StockOverview;
