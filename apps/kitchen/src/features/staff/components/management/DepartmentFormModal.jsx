import { Plus as FiPlus, Save as FiSave } from "lucide-react";
import { useMemo, useState } from "react";
import Modal from "@/components/ui/Modal.jsx";
import ActionButton from "@/components/ui/button/ActionButton.jsx";
import DepartmentIcon from "./DepartmentIcon.jsx";
import {
  DEFAULT_COLOR,
  DEFAULT_ICON,
  DEPARTMENT_COLORS,
  DEPARTMENT_ICONS,
  suggestCode,
} from "../../utils/departmentOptions.js";

const EMPTY = {
  name: "",
  code: "",
  description: "",
  status: "ACTIVE",
  icon: DEFAULT_ICON,
  color: DEFAULT_COLOR,
};

const inputClass =
  "w-full rounded-lg border bg-background-50 px-3 py-2.5 text-xs text-surface-600 outline-none placeholder:text-surface-600 focus:border-emerald-600";

const validate = (values) => {
  const errors = {};
  const name = values.name.trim();

  if (name.length < 2 || name.length > 80)
    errors.name = "Enter a name (2-80 characters).";
  if (!/^[A-Za-z0-9]{2,6}$/.test(values.code.trim()))
    errors.code = "2-6 letters or digits, e.g. FO.";
  if (values.description.length > 300)
    errors.description = "At most 300 characters.";

  return errors;
};

const DepartmentFormModal = ({
  open,
  mode = "create",
  department,
  onClose,
  onSubmit,
}) => {
  const isEdit = mode === "edit";

  // Key changes when modal opens/closes or department changes, triggering remount
  const formKey = open
    ? isEdit && department
      ? department._id
      : "new"
    : "closed";

  const initialValues = useMemo(
    () =>
      isEdit && department
        ? {
            name: department.name || "",
            code: department.code || "",
            description: department.description || "",
            status: department.isActive ? "ACTIVE" : "INACTIVE",
            icon: department.icon || DEFAULT_ICON,
            color: department.color || DEFAULT_COLOR,
          }
        : EMPTY,
    [isEdit, department],
  );

  const [values, setValues] = useState(() => initialValues);
  const [codeTouched, setCodeTouched] = useState(isEdit);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const change = (key, value) => {
    setValues((previous) => {
      const next = { ...previous, [key]: value };

      if (key === "name" && !codeTouched) next.code = suggestCode(value);
      return next;
    });
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();

    const found = validate(values);
    setErrors(found);
    setFormError("");

    if (Object.keys(found).length > 0) return;

    setSaving(true);

    try {
      await onSubmit({
        name: values.name.trim(),
        code: values.code.trim().toUpperCase(),
        description: values.description.trim(),
        status: values.status,
        icon: values.icon,
        color: values.color,
      });
    } catch (error) {
      setFormError(error.message || "Could not save the department.");
      setSaving(false);
    }
  };

  const fieldBorder = (key) =>
    errors[key] ? "border-red-500/60" : "border-surface-200";

  return (
    <Modal
      key={formKey}
      open={open}
      onClose={saving ? undefined : onClose}
      title={isEdit ? "Edit Department" : "Add Department"}
      maxWidth="max-w-xl"
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {formError && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/30 bg-rose-600/10 p-2.5 text-xs text-rose-600"
          >
            {formError}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="dept-name"
              className="text-surface-600 mb-1.5 block text-xs font-medium"
            >
              Department Name <span className="text-rose-600">*</span>
            </label>
            <input
              id="dept-name"
              value={values.name}
              onChange={(event) => change("name", event.target.value)}
              placeholder="Enter department name"
              maxLength={80}
              aria-invalid={Boolean(errors.name)}
              className={`${inputClass} ${fieldBorder("name")}`}
            />
            {errors.name && (
              <p className="mt-1 text-[11px] text-rose-600">{errors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="dept-code"
              className="text-surface-600 mb-1.5 block text-xs font-medium"
            >
              Department Code <span className="text-rose-600">*</span>
            </label>
            <input
              id="dept-code"
              value={values.code}
              onChange={(event) => {
                setCodeTouched(true);
                change("code", event.target.value.toUpperCase());
              }}
              placeholder="Enter code (e.g. FO)"
              maxLength={6}
              aria-invalid={Boolean(errors.code)}
              className={`${inputClass} ${fieldBorder("code")}`}
            />
            {errors.code ? (
              <p className="mt-1 text-[11px] text-rose-600">{errors.code}</p>
            ) : (
              <p className="text-surface-600 mt-1 text-[11px]">
                Must be unique in your hotel.
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="dept-description"
            className="text-surface-600 mb-1.5 block text-xs font-medium"
          >
            Description <span className="text-surface-600">(Optional)</span>
          </label>
          <textarea
            id="dept-description"
            value={values.description}
            onChange={(event) => change("description", event.target.value)}
            placeholder="Enter department description..."
            rows={3}
            maxLength={300}
            className={`${inputClass} resize-none ${fieldBorder("description")}`}
          />
          <p className="text-surface-600 mt-1 text-right text-[11px]">
            {values.description.length}/300
          </p>
        </div>

        <fieldset>
          <legend className="text-surface-600 mb-1.5 text-xs font-medium">
            Status <span className="text-rose-600">*</span>
          </legend>
          <div className="flex gap-6">
            {[
              ["ACTIVE", "Active"],
              ["INACTIVE", "Inactive"],
            ].map(([value, label]) => (
              <label
                key={value}
                className="text-surface-600 flex cursor-pointer items-center gap-2 text-xs"
              >
                <input
                  type="radio"
                  name="dept-status"
                  value={value}
                  checked={values.status === value}
                  onChange={() => change("status", value)}
                  className="h-4 w-4 accent-emerald-500"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-surface-600 mb-1.5 text-xs font-medium">
            Icon
          </legend>
          <div
            role="radiogroup"
            aria-label="Department icon"
            className="flex flex-wrap gap-2"
          >
            {Object.entries(DEPARTMENT_ICONS).map(([key, { label }]) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={values.icon === key}
                aria-label={label}
                title={label}
                onClick={() => change("icon", key)}
                className={`rounded-lg border p-1 transition ${
                  values.icon === key
                    ? "bg-primary-500/10 border-emerald-500"
                    : "border-surface-200 hover:bg-background-100"
                }`}
              >
                <DepartmentIcon
                  icon={key}
                  color={values.color}
                  boxClass="h-7 w-7"
                  size={15}
                />
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-surface-600 mb-1.5 text-xs font-medium">
            Colour
          </legend>
          <div
            role="radiogroup"
            aria-label="Department colour"
            className="flex flex-wrap gap-2"
          >
            {DEPARTMENT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                role="radio"
                aria-checked={values.color === color}
                aria-label={`Colour ${color}`}
                onClick={() => change("color", color)}
                style={{ backgroundColor: color }}
                className={`h-7 w-7 rounded-full border-2 transition ${
                  values.color === color
                    ? "border-white"
                    : "border-transparent hover:scale-110"
                }`}
              />
            ))}
          </div>
        </fieldset>

        <div className="border-surface-200 flex items-center justify-end gap-2 border-t pt-4">
          <ActionButton variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </ActionButton>
          <ActionButton
            type="submit"
            icon={isEdit ? <FiSave size={14} /> : <FiPlus size={14} />}
            disabled={saving}
          >
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Department"}
          </ActionButton>
        </div>
      </form>
    </Modal>
  );
};

export default DepartmentFormModal;
