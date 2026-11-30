import { Copy as FiCopy, Eye as FiEye, Save as FiSave } from "lucide-react";
const RecipeHeader = ({ onDuplicate, onPreview, onSave, saving }) => {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onDuplicate}
        className="border-surface-200 text-surface-600 hover:border-surface-200 hover:text-brand-900 flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition"
      >
        <FiCopy size={14} />
        Duplicate
      </button>

      <button
        type="button"
        onClick={onPreview}
        className="border-surface-200 text-surface-600 hover:border-surface-200 hover:text-brand-900 flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition"
      >
        <FiEye size={14} />
        Preview
      </button>

      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className="-400 bg-primary-500 flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
      >
        <FiSave size={14} />
        {saving ? "Saving..." : "Save Changes"}
      </button>
    </div>
  );
};

export default RecipeHeader;
