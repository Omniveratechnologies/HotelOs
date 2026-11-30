import { Trash2 as FiTrash2 } from "lucide-react";
const DeleteButton = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      title="Delete"
      className="rounded-md p-2 text-rose-600 transition hover:bg-rose-600/10 hover:text-rose-600"
    >
      <FiTrash2 size={15} />
    </button>
  );
};

export default DeleteButton;
