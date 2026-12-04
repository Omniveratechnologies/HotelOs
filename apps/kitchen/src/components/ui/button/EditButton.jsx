import { Pencil as FiEdit2 } from "lucide-react";
const EditButton = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      title="Edit"
      className="text-primary-600 hover:bg-primary-500/10 hover:text-primary-600 rounded-md p-2 transition"
    >
      <FiEdit2 size={15} />
    </button>
  );
};

export default EditButton;
