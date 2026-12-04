import { useEffect, useState } from "react";

import API_BASE_URL from "@/config/api.js";

import Sidebar from "@/components/hamburger/SideBar.jsx";
import Navbar from "@/components/ui/Navbar.jsx";

import OrdersTable from "../components/OrdersTable.jsx";
import ViewOrderModal from "../components/ViewOrderModal.jsx";

const NewOrders = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [navbarSearchTerm, setNavbarSearchTerm] = useState("");

  const [orders, setOrders] = useState([]);
  const [viewingOrder, setViewingOrder] = useState(null);

  const ORDERS_API = `${API_BASE_URL}/kitchen/orders`;

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await fetch(ORDERS_API);

        if (!response.ok) {
          throw new Error(`Failed to fetch orders: ${response.status}`);
        }

        const data = await response.json();

        setOrders(data);
      } catch (error) {
        console.error("Error fetching orders:", error);
      }
    };

    fetchOrders();
  }, [ORDERS_API]);

  const newOrders = orders.filter((order) =>
    ["NEW", "CONFIRMED"].includes(order.status),
  );

  return (
    <div className="bg-background-50 text-brand-900 relative h-screen overflow-hidden">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />

      <div className="h-full overflow-y-auto transition-[margin] duration-300 ease-in-out">
        <Navbar
          title="New Orders"
          subtitle="View and manage newly received room service orders."
          isMenuOpen={isMenuOpen}
          setIsMenuOpen={setIsMenuOpen}
          searchTerm={navbarSearchTerm}
          setSearchTerm={setNavbarSearchTerm}
        />

        <section className="border-surface-200 bg-background-100 mx-4 mt-4 rounded-lg border">
          <div className="border-surface-200 border-b px-4 py-3">
            <h3 className="text-brand-900 text-base font-semibold">
              New Orders
            </h3>
          </div>

          <OrdersTable
            orders={newOrders}
            onView={(order) => setViewingOrder(order)}
            showActions={true}
          />
        </section>
        <ViewOrderModal
          isOpen={!!viewingOrder}
          onClose={() => setViewingOrder(null)}
          order={viewingOrder}
        />
      </div>
    </div>
  );
};

export default NewOrders;
