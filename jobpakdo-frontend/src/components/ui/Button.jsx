import React from "react";

const variants = {
  primary:
    "bg-primary text-white hover:bg-primary-dark hover:-translate-y-0.5 shadow-soft",
  secondary:
    "bg-white text-primary border border-primary/30 hover:bg-primary-50 hover:-translate-y-0.5",
  accent:
    "bg-accent text-white hover:bg-accent-dark hover:-translate-y-0.5 shadow-soft",
  ghost:
    "bg-transparent text-textp hover:bg-slate-100",
  outline:
    "bg-transparent text-texts border border-borderc hover:border-primary hover:text-primary",
  danger:
    "bg-white text-red-600 border border-red-200 hover:bg-red-50",
};

const sizes = {
  sm: "text-sm px-3.5 py-2",
  md: "text-[15px] px-5 py-2.5",
  lg: "text-base px-7 py-3.5",
};

export default function Button({
  as: Comp = "button",
  variant = "primary",
  size = "md",
  className = "",
  children,
  icon: Icon,
  iconPosition = "left",
  fullWidth = false,
  loading = false,
  disabled,
  ...props
}) {
  const extra = Comp === "button" ? { disabled: disabled || loading, "aria-busy": loading || undefined } : {};
  return (
    <Comp
      className={`inline-flex items-center justify-center gap-2 font-semibold rounded-pill
      transition-all duration-150 ease-out active:translate-y-0 active:shadow-none
      disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap
      ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...extra}
      {...props}
    >
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
      {!loading && Icon && iconPosition === "left" && <Icon size={size === "sm" ? 15 : 18} strokeWidth={2.25} />}
      {children}
      {!loading && Icon && iconPosition === "right" && <Icon size={size === "sm" ? 15 : 18} strokeWidth={2.25} />}
    </Comp>
  );
}
