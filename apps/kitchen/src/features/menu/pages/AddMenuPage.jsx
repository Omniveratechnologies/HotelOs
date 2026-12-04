import { useNavigate } from "react-router";
import { Header } from "@hotelos/ui/components";
import MenuForm from "../components/MenuForm.jsx";

const AddMenu = ({ onClose }) => {
  const navigate = useNavigate();
  const close = onClose || (() => navigate("/menu/manage-menu"));

  return (
    <div className="bg-background-50 text-brand-900 min-h-screen">
      <Header
        pageTitle="Add Menu"
        pageDescription="Add & Edit all menu items, categories, pricing and availability."
      />
      <main className="p-4 sm:p-6">
        <MenuForm onCancel={close} />
      </main>
    </div>
  );
};

export default AddMenu;
