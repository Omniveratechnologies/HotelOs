import {
  UtensilsCrossed as MdFastfood,
  Copy as FiCopy,
  Plus as FiPlus,
} from "lucide-react";
import { useState } from "react";
import { useAsyncData } from "@/hooks/useAsyncData.js";
import { useNavigate } from "react-router";
import Navbar from "@/components/ui/Navbar.jsx";
import Sidebar from "@/components/hamburger/SideBar.jsx";
import Table from "@/components/ui/Table.jsx";
import StatusBadge from "@/components/ui/StatusBadge.jsx";
import EditButton from "@/components/ui/button/EditButton.jsx";
import DeleteButton from "@/components/ui/button/DeleteButton.jsx";
import SearchBar from "@/components/ui/SearchBar.jsx";
import API_BASE_URL from "@/config/api.js";
import { duplicateRecipe } from "../utils/recipeUtils.js";
const RecipesLists = () => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const {
    data: recipes = [],
    loading,
    refresh,
  } = useAsyncData(async (signal) => {
    const res = await fetch(`${API_BASE_URL}/inventory/recipes`, { signal });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.message);
    return data.data || [];
  }, []);

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete "${row.menuItemName}"?`)) return;
    try {
      const res = await fetch(`${API_BASE_URL}/inventory/recipes/${row._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message);
      await refresh();
    } catch (err) {
      console.error("Delete recipe error:", err);
      alert(err.message || "Failed to delete recipe.");
    }
  };

  const handleDuplicate = async (row) => {
    try {
      const duplicated = await duplicateRecipe(API_BASE_URL, row._id);
      await refresh();
      navigate(`/inventory/recipe/${duplicated._id}/edit`);
    } catch (err) {
      console.error("Duplicate recipe error:", err);
      alert(err.message || "Failed to duplicate recipe.");
    }
  };

  const filtered = recipes.filter((r) =>
    r.menuItemName?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const columns = [
    {
      key: "menuItemName",
      label: "Menu Item",
      render: (row) => (
        <div className="flex items-center gap-2 text-left">
          {row.imageUrl ? (
            <img
              src={row.imageUrl}
              alt=""
              className="h-8 w-8 rounded object-cover"
            />
          ) : (
            <div className="bg-background-100 h-8 w-8 rounded" />
          )}
          <span className="text-brand-900 font-medium">{row.menuItemName}</span>
        </div>
      ),
    },
    { key: "category", label: "Category" },
    {
      key: "sellingPrice",
      label: "Price (₹)",
      render: (row) => `₹${row.sellingPrice}`,
    },
    {
      key: "foodCostPercentage",
      label: "Food Cost %",
      render: (row) => `${row.foodCostPercentage}%`,
    },
    {
      key: "profitMarginPercentage",
      label: "Profit Margin %",
      render: (row) => `${row.profitMarginPercentage}%`,
    },
    {
      key: "isActive",
      label: "Status",
      render: (row) => (
        <StatusBadge status={row.isActive ? "RECEIVED" : "CANCELLED"} />
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex items-center justify-center gap-1">
          <EditButton
            onClick={() => navigate(`/inventory/recipe/${row._id}/edit`)}
          />
          <button
            type="button"
            onClick={() => handleDuplicate(row)}
            title="Duplicate"
            className="text-brand-700 rounded-md p-2 transition hover:bg-blue-500/10 hover:text-blue-300"
          >
            <FiCopy size={15} />
          </button>
          <DeleteButton onClick={() => handleDelete(row)} />
        </div>
      ),
    },
  ];

  return (
    <div className="bg-background-50 text-brand-900 relative h-screen overflow-hidden">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />

      <div className="h-full overflow-y-auto transition-[margin] duration-300 ease-in-out">
        <Navbar
          icon={<MdFastfood />}
          iconColor="text-primary-600"
          bgColor="bg-primary-500/10"
          title="Recipes"
          subtitle="View recipes, ingredients, and cost."
          breadcrumb="Inventory → Recipes"
          isMenuOpen={isMenuOpen}
          setIsMenuOpen={setIsMenuOpen}
          showPageHeading
          placeholder="Search ingredients, suppliers, categories..."
          pageAction={
            <button
              type="button"
              onClick={() => navigate("/inventory/recipe/add")}
              className="hover:bg-white-400 bg-primary-500 flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold text-white transition"
            >
              <FiPlus size={15} />
              Add Recipe
            </button>
          }
        />

        <main className="p-3 sm:p-4 lg:p-6">
          <div className="bg-slate border-surface-200/70 rounded-xl border p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-brand-900 text-base font-semibold">
                All Recipes
              </h2>
              <SearchBar
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                placeholder="Search recipes..."
              />
            </div>

            {loading ? (
              <p className="text-surface-600 py-10 text-center text-sm">
                Loading...
              </p>
            ) : (
              <Table
                columns={columns}
                data={filtered}
                onRowClick={(row) =>
                  navigate(`/inventory/recipe/${row._id}/edit`)
                }
                emptyMessage="No recipes yet. Click 'Add Recipe' to create your first one."
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default RecipesLists;
