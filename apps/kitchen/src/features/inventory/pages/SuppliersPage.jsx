import { Boxes as MdInventory, Circle as FaPlus } from "lucide-react";
import { useState } from "react";

import Navbar from "@/components/ui/Navbar.jsx";
import Sidebar from "@/components/hamburger/SideBar.jsx";
import SuppliersCard from "../components/suppliers/SuppliersCard.jsx";
import SuppliersHeader from "../components/suppliers/SuppliersHeader.jsx";
import SuppliersTable from "../components/suppliers/SuppliersTable.jsx";
import { useNavigate } from "react-router";

const Suppliers = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [navbarSearchTerm, setNavbarSearchTerm] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [filterValues, setFilterValues] = useState({
    category: "ALL",
    status: "ALL",
  });

  const navigate = useNavigate("");

  return (
    <div className="bg-background-50 text-brand-900 relative h-screen overflow-hidden">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />

      <div className="h-full overflow-y-auto transition-[margin] duration-300 ease-in-out">
        <Navbar
          icon={<MdInventory />}
          iconColor="text-primary-600"
          bgColor="bg-primary-500/10"
          title="Suppliers"
          subtitle="Manage your suppliers, contacts and purchase history."
          isMenuOpen={isMenuOpen}
          breadcrumb="Inventory → Suppliers"
          placeholder="Search ingredients, suppliers, categories..."
          pageAction={
            <button
              type="button"
              onClick={() => navigate("add-suppliers")}
              className="hover:bg-white-500 bg-primary-500 flex items-center gap-2 rounded-lg border p-2 text-sm text-white"
            >
              <FaPlus />
              Add Supplier
            </button>
          }
          showPageHeading
          setIsMenuOpen={setIsMenuOpen}
          navbarSearchTerm={navbarSearchTerm}
          setNavbarSearchTerm={setNavbarSearchTerm}
        />

        <main className="mt-3 p-3 sm:p-4 lg:p-6">
          <SuppliersCard />
          <SuppliersHeader
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            filterValues={filterValues}
            setFilterValues={setFilterValues}
          />

          <SuppliersTable searchTerm={searchTerm} filterValues={filterValues} />
        </main>
      </div>
    </div>
  );
};

export default Suppliers;
