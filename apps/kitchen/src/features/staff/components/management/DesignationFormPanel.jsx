import { X as FiX } from "lucide-react";
import DesignationForm from "./DesignationForm.jsx";

const DesignationFormPanel = ({ onClose, ...formProps }) => (
  <aside
    aria-label={
      formProps.mode === "edit" ? "Edit designation" : "Add designation"
    }
    className="border-surface-200 bg-background-100 sticky top-4 rounded-xl border p-5"
  >
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-brand-900 text-sm font-semibold">
        {formProps.mode === "edit" ? "Edit Designation" : "Add Designation"}
      </h2>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md p-1 transition"
        >
          <FiX size={16} />
        </button>
      )}
    </div>

    <DesignationForm {...formProps} onCancel={onClose} />
  </aside>
);

export default DesignationFormPanel;
