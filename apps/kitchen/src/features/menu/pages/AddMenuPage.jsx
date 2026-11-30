import { useState } from "react";
import { useNavigate } from "react-router";

import Navbar from "@/components/ui/Navbar.jsx";
import Sidebar from "@/components/hamburger/SideBar.jsx";
import MenuForm from "../components/MenuForm.jsx";

const AddMenu = ({ onClose }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [navbarSearchTerm, setNavbarSearchTerm] = useState("");
  const navigate = useNavigate();
  const close = onClose || (() => navigate("/menu/manage-menu"));

  return (
    <div className="bg-background-50 text-brand-900 relative h-screen overflow-hidden">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />

      <div className="h-full overflow-y-auto transition-[margin] duration-300 ease-in-out">
        <Navbar
          title="Add Menu"
          subtitle="Add & Edit all menu items, categories, pricing and availability."
          isMenuOpen={isMenuOpen}
          setIsMenuOpen={setIsMenuOpen}
          navbarSearchTerm={navbarSearchTerm}
          setNavbarSearchTerm={setNavbarSearchTerm}
        />

        <main className="mt-3 p-3 sm:p-4 lg:p-6">
          <MenuForm onCancel={close} />
        </main>
      </div>
    </div>
  );
};

export default AddMenu;
