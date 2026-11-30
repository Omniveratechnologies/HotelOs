import { X as FiX } from "lucide-react";
import { useState } from "react";
import FormField from "@/components/FormField.jsx";

const ModalFormContent = ({
  onClose,
  title,
  subtitle,
  fields,
  submitText,
  onSubmit,
  initialData,
  showCancel,
}) => {
  const getInitialValues = () =>
    fields.reduce((acc, field) => {
      acc[field.name] = initialData[field.name] ?? field.defaultValue ?? "";

      return acc;
    }, {});

  const [formData, setFormData] = useState(getInitialValues);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    onSubmit(formData);
  };

  return (
    <div
      className="bg-background-100/30 fixed inset-0 z-[100] flex items-center justify-center px-4"
      onClick={onClose}
    >
      <div
        className="border-surface-200 bg-background-100 w-full max-w-lg rounded-xl border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-surface-200 flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-brand-900 text-base font-semibold">{title}</h2>

            {subtitle && (
              <p className="text-surface-600 mt-1 text-xs">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-surface-600 hover:bg-background-100 hover:text-brand-900 flex h-8 w-8 items-center justify-center rounded-lg transition"
          >
            <FiX size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <div
                key={field.name}
                className={field.fullWidth ? "sm:col-span-2" : ""}
              >
                <FormField
                  {...field}
                  value={formData[field.name] ?? ""}
                  onChange={handleChange}
                />
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-end gap-2">
            {showCancel && (
              <button
                type="button"
                onClick={onClose}
                className="border-surface-200 text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-lg border px-4 py-2 text-xs font-medium transition"
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              className="bg-primary-500 text-brand-900 hover:bg-primary-500 rounded-lg px-4 py-2 text-xs font-medium transition"
            >
              {submitText}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
const EMPTY_ARRAY = [];
const EMPTY_OBJECT = {};
const ModalForm = ({
  isOpen,
  onClose,
  title = "Add New",
  subtitle = "",
  fields = EMPTY_ARRAY,
  submitText = "Submit",
  onSubmit,
  initialData = EMPTY_OBJECT,
  showCancel = true,
}) => {
  if (!isOpen) {
    return null;
  }

  return (
    <ModalFormContent
      key={JSON.stringify(initialData)}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      fields={fields}
      submitText={submitText}
      onSubmit={onSubmit}
      initialData={initialData}
      showCancel={showCancel}
    />
  );
};

export default ModalForm;
