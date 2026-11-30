/* oxlint-disable react/set-state-in-effect */
import {
  AlertTriangle as IoWarning,
  Download as FiDownload,
  ShoppingCart as FiShoppingCart,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import API_BASE_URL from "@/config/api.js";

import Navbar from "@/components/ui/Navbar.jsx";
import Sidebar from "@/components/hamburger/SideBar.jsx";

import LowStockItemsCard from "../components/lowStock/LowStockItemsCard.jsx";
import LowStockItemsHeader from "../components/lowStock/LowStockItemsHeader.jsx";
import LowStockItemsTable from "../components/lowStock/LowStockItemsTable.jsx";
import LowStockItemsFilterCard from "../components/lowStock/LowStockItemsFilterCard.jsx";
import LowStockItemsViewModal from "../components/lowStock/LowStockItemsViewModal.jsx";
import LowStockItemsReorderModal from "../components/lowStock/LowStockItemsReorderModal.jsx";
import BulkActionsCard from "../components/lowStock/BulkActionsCard.jsx";
import ReorderSummaryCard from "../components/lowStock/ReorderSummaryCard.jsx";
import Pagination from "@/components/ui/Pagination.jsx";
import {
  exportLowStockToExcel,
  printLowStockList,
  createPurchaseOrder,
} from "../utils/lowStockItemsUtils.js";
import { useNavigate } from "react-router";

const LowStockItems = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [navbarSearchTerm, setNavbarSearchTerm] = useState("");

  const [activeTab, setActiveTab] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const [selectedItem, setSelectedItem] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showReorderModal, setShowReorderModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const [lowStockItems, setLowStockItems] = useState([]);
  const [purchaseHistory, setPurchaseHistory] = useState([]);
  const [, setLoading] = useState(false);
  const [, setIsFilterOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const [filterValues, setFilterValues] = useState({
    statuses: {
      critical: true,
      low: true,
      outOfStock: true,
    },
    category: "all",
    supplier: "all",
    sortBy: "currentStockAsc",
  });

  const fetchLowStockItems = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}/inventory/low-stock`);

      if (!response.ok) {
        throw new Error("Failed to fetch low stock items");
      }

      const result = await response.json();

      if (result.success) {
        setLowStockItems(result.data);
      }
    } catch (error) {
      console.error("Failed to fetch low stock items:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPurchaseHistory = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/inventory/purchase-history`,
      );

      if (!response.ok) {
        throw new Error("Failed to fetch purchase history");
      }

      const result = await response.json();

      if (result.success) {
        setPurchaseHistory(result.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch purchase history:", error);
    }
  }, []);

  useEffect(() => {
    fetchLowStockItems();
    fetchPurchaseHistory();
  }, [fetchLowStockItems, fetchPurchaseHistory]);

  const tabs = [
    {
      label: `All (${lowStockItems.length})`,
      value: "all",
    },
    {
      label: `Critical (${
        lowStockItems.filter((item) => item.status === "CRITICAL").length
      })`,
      value: "critical",
    },
    {
      label: `Low (${
        lowStockItems.filter((item) => item.status === "LOW").length
      })`,
      value: "low",
    },
    {
      label: `Out of Stock (${
        lowStockItems.filter((item) => item.status === "OUT OF STOCK").length
      })`,
      value: "outOfStock",
    },
  ];

  const handleApplyFilters = (filters) => {
    setFilterValues(filters);
  };

  const handleClearFilters = (filters) => {
    setFilterValues(filters);
  };

  const getSupplierForItem = (item) => {
    const found = purchaseHistory.find((p) => {
      const purchaseItemId = p.inventoryItem?._id || p.inventoryItem;
      return purchaseItemId === item._id;
    });

    return found?.supplierName || "";
  };

  const filteredItems = lowStockItems
    .filter((item) => {
      if (activeTab === "critical" && item.status !== "CRITICAL") {
        return false;
      }

      if (activeTab === "low" && item.status !== "LOW") {
        return false;
      }

      if (activeTab === "outOfStock" && item.status !== "OUT OF STOCK") {
        return false;
      }

      if (
        searchTerm &&
        !item.name.toLowerCase().includes(searchTerm.toLowerCase())
      ) {
        return false;
      }

      const statusAllowed =
        (item.status === "CRITICAL" && filterValues.statuses.critical) ||
        (item.status === "LOW" && filterValues.statuses.low) ||
        (item.status === "OUT OF STOCK" && filterValues.statuses.outOfStock);

      if (!statusAllowed) {
        return false;
      }

      if (
        filterValues.category !== "all" &&
        item.category !== filterValues.category
      ) {
        return false;
      }

      if (filterValues.supplier !== "all") {
        const supplier = getSupplierForItem(item);

        if (supplier !== filterValues.supplier) {
          return false;
        }
      }

      return true;
    })
    .toSorted((a, b) => {
      switch (filterValues.sortBy) {
        case "currentStockDesc":
          return b.currentStock - a.currentStock;

        case "reorderQuantityDesc":
          return b.reorderQuantity - a.reorderQuantity;

        case "reorderQuantityAsc":
          return a.reorderQuantity - b.reorderQuantity;

        case "currentStockAsc":
        default:
          return a.currentStock - b.currentStock;
      }
    });

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const handleView = (item) => {
    setSelectedItem(item);
    setShowViewModal(true);
  };

  const handleReorder = (item) => {
    setSelectedItem(item);
    setShowReorderModal(true);
  };
  // oxlint-disable-next-line react/set-state-in-effect
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    // Reset page when filters/search/tab change
    void activeTab;
    void searchTerm;
    void filterValues;
    setCurrentPage(1);
  }, [activeTab, searchTerm, filterValues]);

  const handleSelectAll = (items) => {
    const itemIds = items.map((item) => item._id);

    const allSelected =
      itemIds.length > 0 && itemIds.every((id) => selectedIds.includes(id));

    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(itemIds);
    }
  };

  const handleToggleItem = (itemId) => {
    setSelectedIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId],
    );
  };

  const handleCreatePurchaseOrder = async (ids) => {
    try {
      const selectedItems = lowStockItems.filter((item) =>
        ids.includes(item._id),
      );

      if (selectedItems.length === 0) {
        return;
      }

      await createPurchaseOrder(selectedItems);
      setSelectedIds([]);
    } catch (error) {
      console.error("Create purchase order error:", error);
    }
  };

  const navigate = useNavigate("");
  const handlePurchaseHistory = () => {
    navigate("/inventory/purchase-orders/create-purchase-order");
  };
  return (
    <div className="bg-background-50 text-brand-900 relative h-screen overflow-hidden">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />

      <div className="h-full overflow-y-auto transition-[margin] duration-300 ease-in-out">
        <Navbar
          icon={<IoWarning />}
          iconColor="text-primary-600"
          bgColor="bg-primary-500/10"
          title="Low Stock Items"
          subtitle="Items that are at or below the minimum stock level. Take action to avoid stockouts"
          isMenuOpen={isMenuOpen}
          breadcrumb="Inventory → Low Stock Items"
          showPageHeading
          setIsMenuOpen={setIsMenuOpen}
          navbarSearchTerm={navbarSearchTerm}
          setNavbarSearchTerm={setNavbarSearchTerm}
          pageAction={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportLowStockToExcel(lowStockItems)}
                className="border-surface-200 text-surface-600 hover:border-surface-200 hover:bg-background-100 hover:text-brand-900 flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition"
              >
                <FiDownload size={14} />
                <span>Export</span>
              </button>

              <button
                type="button"
                onClick={handlePurchaseHistory}
                className="hover:bg-white-300 bg-primary-500 flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-white transition"
              >
                <FiShoppingCart size={14} />
                <span>Purchase History</span>
              </button>
            </div>
          }
        />

        <main className="mt-3 p-3 pb-6 sm:p-4 lg:p-6">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_288px]">
            <div className="min-w-0">
              <LowStockItemsCard items={lowStockItems} />

              <section className="border-surface-200 bg-background-100 mt-4 rounded-xl border">
                <div className="border-surface-200 border-b px-4 py-4">
                  <LowStockItemsHeader
                    tabs={tabs}
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                  />
                </div>

                <div className="px-4 py-2">
                  <LowStockItemsTable
                    items={paginatedItems}
                    onReorder={handleReorder}
                    onView={handleView}
                    selectedIds={selectedIds}
                    onToggleItem={handleToggleItem}
                  />
                </div>

                <div className="border-surface-200 border-t px-4 py-3">
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                </div>
              </section>
            </div>

            <div className="flex flex-col gap-4">
              <LowStockItemsFilterCard
                items={lowStockItems}
                purchaseHistory={purchaseHistory}
                filterValues={filterValues}
                onApply={handleApplyFilters}
                onClear={handleClearFilters}
                onClose={() => setIsFilterOpen(false)}
              />

              <BulkActionsCard
                items={lowStockItems}
                selectedIds={selectedIds}
                onSelectAll={handleSelectAll}
                onCreatePurchaseOrder={handleCreatePurchaseOrder}
                onExportExcel={exportLowStockToExcel}
                onPrintList={printLowStockList}
              />

              <ReorderSummaryCard items={lowStockItems} />
            </div>
          </div>
        </main>

        {showViewModal && (
          <LowStockItemsViewModal
            item={selectedItem}
            onClose={() => {
              setShowViewModal(false);
              setSelectedItem(null);
            }}
          />
        )}

        {showReorderModal && (
          <LowStockItemsReorderModal
            item={selectedItem}
            onClose={(success) => {
              setShowReorderModal(false);
              setSelectedItem(null);

              if (success) {
                fetchLowStockItems();
                fetchPurchaseHistory();
              }
            }}
          />
        )}
      </div>
    </div>
  );
};

export default LowStockItems;
