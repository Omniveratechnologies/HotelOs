import { useId } from "react";

const EMPTY_ARRAY = [];

/**
 * Light-themed form field kept for react-hook-form `register()` compatibility
 * and for select/textarea fields (the shared Input only renders <input>).
 */
const FormField = ({
  label,
  name,
  type = "text",
  value,
  onChange,
  onValueChange,
  maxLength,
  placeholder = "",
  options = EMPTY_ARRAY,
  required = false,
  icon: Icon,
  register,
  error,
  disabled = false,
  min,
  max,
  autoComplete,
}) => {
  const generatedId = useId();
  const id = `${name}-${generatedId}`;
  const errorId = `${id}-error`;

  const commonClass =
    "w-full rounded-lg border border-surface-200 bg-white px-3 py-2.5 text-sm text-brand-900 outline-none placeholder:text-surface-500 focus:border-primary-400 focus:ring-1 focus:ring-primary-400 disabled:cursor-not-allowed disabled:opacity-50";

  const registration = register ? register(name) : {};

  const registeredProps = register
    ? {
        ...registration,
        onChange: (event) => {
          registration.onChange(event);
          onValueChange?.(event.target.value);
        },
      }
    : {};

  const controlledProps =
    value !== undefined
      ? {
          value,
          onChange: (event) => {
            onChange?.(event);
            onValueChange?.(event.target.value);
          },
        }
      : {};

  const sharedProps = {
    id,
    name,
    required,
    disabled,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? errorId : undefined,
    ...(register ? registeredProps : {}),
    ...controlledProps,
  };

  const errorMessage = typeof error === "string" ? error : error?.message;

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="text-brand-700 mb-1.5 block text-xs font-medium"
      >
        {label}
        {required && <span className="ml-1 text-rose-600">*</span>}
      </label>

      {type === "select" ? (
        <select {...sharedProps} className={commonClass}>
          <option value="">Select {label}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea
          {...sharedProps}
          placeholder={placeholder}
          rows={3}
          maxLength={maxLength}
          className={`${commonClass} resize-y`}
        />
      ) : (
        <div className="relative">
          {Icon && (
            <Icon
              size={15}
              aria-hidden="true"
              className="text-surface-500 absolute top-1/2 left-3 -translate-y-1/2"
            />
          )}
          <input
            {...sharedProps}
            type={type}
            placeholder={placeholder}
            maxLength={maxLength}
            min={min}
            max={max}
            autoComplete={autoComplete}
            className={`${commonClass} ${Icon ? "pl-9" : ""}`}
          />
        </div>
      )}

      {errorMessage && (
        <p id={errorId} role="alert" className="mt-1 text-xs text-rose-600">
          {errorMessage}
        </p>
      )}
    </div>
  );
};

export default FormField;
