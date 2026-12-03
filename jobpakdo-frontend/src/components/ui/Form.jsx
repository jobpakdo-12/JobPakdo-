import React, { useState } from "react";
import { ChevronDown, Check, Eye, EyeOff, AlertCircle, Search as SearchIcon } from "lucide-react";

export function Label({ children, htmlFor, required }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-textp mb-1.5">
      {children} {required && <span className="text-accent">*</span>}
    </label>
  );
}

export function Input({ icon: Icon, error, className = "", type = "text", ...props }) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword ? (show ? "text" : "password") : type;
  return (
    <div className="relative">
      {Icon && (
        <Icon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texts" />
      )}
      <input
        type={inputType}
        className={`w-full rounded-input border ${error ? "border-red-400" : "border-borderc"}
        bg-white px-4 py-2.5 text-[15px] text-textp placeholder:text-slate-400
        transition-shadow duration-150 outline-none
        focus:border-primary focus:shadow-focus
        ${Icon ? "pl-10" : ""} ${isPassword ? "pr-10" : ""} ${className}`}
        {...props}
      />
      {isPassword && (
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-texts hover:text-textp"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      )}
      {error && (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600">
          <AlertCircle size={13} /> {error}
        </p>
      )}
    </div>
  );
}

export function SearchInput({ placeholder = "Search...", className = "", ...props }) {
  return <Input icon={SearchIcon} placeholder={placeholder} className={className} {...props} />;
}

export function Select({ children, className = "", error, ...props }) {
  return (
    <div className="relative">
      <select
        className={`w-full appearance-none rounded-input border ${error ? "border-red-400" : "border-borderc"}
        bg-white px-4 py-2.5 pr-10 text-[15px] text-textp outline-none
        focus:border-primary focus:shadow-focus transition-shadow duration-150 ${className}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-texts" />
    </div>
  );
}

export function Checkbox({ label, checked, onChange, className = "", disabled = false }) {
  const toggle = () => !disabled && onChange && onChange(!checked);
  return (
    <span
      role="checkbox"
      aria-checked={!!checked}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          toggle();
        }
      }}
      className={`inline-flex items-center gap-2.5 select-none ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${className}`}
    >
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors
        ${checked ? "bg-primary border-primary" : "bg-white border-borderc"}`}
      >
        {checked && <Check size={13} strokeWidth={3} className="text-white" />}
      </span>
      {label && <span className="text-sm text-texts">{label}</span>}
    </span>
  );
}

export function Radio({ label, checked, onChange, className = "" }) {
  return (
    <label className={`inline-flex items-center gap-2.5 cursor-pointer select-none ${className}`}>
      <span
        onClick={() => onChange && onChange()}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors
        ${checked ? "border-primary" : "border-borderc"}`}
      >
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
      </span>
      {label && <span className="text-sm text-texts">{label}</span>}
    </label>
  );
}

export function Textarea({ error, className = "", rows = 4, ...props }) {
  return (
    <div>
      <textarea
        rows={rows}
        className={`w-full rounded-input border ${error ? "border-red-400" : "border-borderc"} bg-white px-4 py-2.5 text-[15px] text-textp
        placeholder:text-slate-400 outline-none transition-shadow duration-150 focus:border-primary focus:shadow-focus ${className}`}
        {...props}
      />
      {error && (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600">
          <AlertCircle size={13} /> {error}
        </p>
      )}
    </div>
  );
}
