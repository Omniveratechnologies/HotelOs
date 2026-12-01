import { Modal } from "@hotelos/ui/components";
import OrderDetails from "./OrderDetails.jsx";

export default function OrderDetailsModal({ order, onClose }) {
  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title={`Order details · ${order?._id?.slice(-6) || ""}`}
      subtitle={order?.orderedFrom}
      maxWidth="lg"
    >
      <OrderDetails order={order} />
    </Modal>
  );
}
