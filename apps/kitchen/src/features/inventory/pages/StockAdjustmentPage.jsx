import { Boxes as MdInventory } from "lucide-react";
import { useState, useEffect } from "react";
import API_BASE_URL from "@/config/api.js";

import Navbar from "@/components/ui/Navbar.jsx";
import Sidebar from "@/components/hamburger/SideBar.jsx";
import StockAdjustmentForm from "../components/stockAdjustment/StockAdjustmentForm.jsx";
import { useNavigate } from "react-router";

const StockAdjustment = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const handleAdjustmentSubmit = async (formData) => {
    try {
      setSaving(true);

      const response = await fetch(`${API_BASE_URL}/inventory/adjustments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const responseText = await response.text();

      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Server returned HTML instead of JSON. Check the API URL and backend route. Status: ${response.status}`,
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to confirm stock adjustment");
      }

      alert("Stock adjustment completed successfully.");
      navigate(-1);
    } catch (error) {
      console.error("Stock adjustment error:", error);
      alert(error.message || "Failed to adjust stock.");
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => {
    const fetchInventoryItems = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/inventory/items`);

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch inventory items");
        }

        setInventoryItems(result.data ?? []);
      } catch (error) {
        console.error("Fetch inventory items error:", error);
      }
    };

    fetchInventoryItems();
  }, []);

  return (
    <div className="bg-background-50 text-brand-900 relative h-screen overflow-hidden">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />

      <div className="h-full overflow-y-auto transition-[margin] duration-300 ease-in-out">
        <Navbar
          icon={<MdInventory />}
          iconColor="text-primary-600"
          bgColor="bg-primary-500/10"
          title="Stock Adjustment"
          subtitle="Adjust stock to match physical count."
          isMenuOpen={isMenuOpen}
          setIsMenuOpen={setIsMenuOpen}
          breadcrumb="Inventory → Stock Adjustment"
          showPageHeading
          placeholder="Search ingredients, suppliers, categories..."
          pageAction={
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                disabled={saving}
                className="border-surface-200 text-surface-600 hover:bg-background-100 rounded-lg border px-4 py-2.5 text-sm font-medium transition disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                form="stock-adjustment-form"
                disabled={saving}
                className="hover:bg-white-400 bg-primary-500 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Confirm Adjustment"}
              </button>
            </div>
          }
        />

        <main className="mt-3 p-3 sm:p-4 lg:p-6">
          <StockAdjustmentForm
            inventoryItems={inventoryItems}
            onSubmit={handleAdjustmentSubmit}
            loading={saving}
          />
        </main>
      </div>
    </div>
  );
};

export default StockAdjustment;
