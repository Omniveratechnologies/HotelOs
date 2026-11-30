import { Eye as FiEye } from "lucide-react";
const ViewButton = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      title="View"
      className="text-brand-700 rounded-md p-2 transition hover:bg-blue-500/10 hover:text-blue-300"
    >
      <FiEye size={15} />
    </button>
  );
};

export default ViewButton;
