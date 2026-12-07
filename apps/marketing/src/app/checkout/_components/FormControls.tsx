import type { ReactNode } from "react";
import { CircleX, Info } from "lucide-react";

type Tone = "error" | "info" | "success";

export function Banner({
  tone = "error",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  const styles: Record<Tone, string> = {
    error: "border-red-200 bg-red-50 text-red-800",
    info: "border-primary-200 bg-primary-50 text-brand-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  };
  const Icon = tone === "error" ? CircleX : Info;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${styles[tone]}`}
    >
      <Icon size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

interface InputFieldProps {
  id: string;
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

const baseInput =
  "w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-brand-900 outline-none transition placeholder:text-surface-500 focus:ring-2 focus:ring-primary-400/30 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:bg-surface-100";

export function InputField({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  autoComplete,
  hint,
  min,
  max,
  step,
  maxLength,
  required,
  disabled,
  className = "",
}: InputFieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="text-brand-800 mb-1.5 block text-xs font-semibold"
      >
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        min={min}
        max={max}
        step={step}
        maxLength={maxLength}
        required={required}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        className={`${baseInput} ${error ? "border-red-400" : "border-surface-300 focus:border-primary-400"}`}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="text-surface-600 mt-1 text-xs">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  error?: string;
  hint?: string;
  className?: string;
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  error,
  hint,
  className = "",
}: SelectFieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="text-brand-800 mb-1.5 block text-xs font-semibold"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        className={`${baseInput} ${error ? "border-red-400" : "border-surface-300 focus:border-primary-400"}`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint && !error && (
        <p id={`${id}-hint`} className="text-surface-600 mt-1 text-xs">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

interface TextareaFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  maxLength?: number;
}

export function TextareaField({
  id,
  label,
  value,
  onChange,
  error,
  placeholder,
  maxLength,
}: TextareaFieldProps) {
  return (
    <div className="sm:col-span-2">
      <label
        htmlFor={id}
        className="text-brand-800 mb-1.5 block text-xs font-semibold"
      >
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={2}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${baseInput} resize-none ${error ? "border-red-400" : "border-surface-300 focus:border-primary-400"}`}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function StepHeading({
  step,
  title,
  description,
}: {
  step: number;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6">
      <span className="text-primary-700 text-xs font-bold tracking-widest uppercase">
        Step {step} of 4
      </span>
      <h2 className="text-brand-900 mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
        {title}
      </h2>
      <p className="text-brand-700/70 mt-2 text-sm leading-relaxed">
        {description}
      </p>
    </div>
  );
}
