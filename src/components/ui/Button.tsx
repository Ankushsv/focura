import React from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] border border-transparent font-semibold",
  secondary:
    "bg-[#282F24] hover:border-[#8E7AA6] text-[#ECEFE8] border border-[#3E4839] font-semibold",
  ghost:
    "bg-transparent hover:bg-[#282F24] text-[#B4BDB0] hover:text-[#ECEFE8] border border-transparent font-medium",
  danger:
    "bg-[rgba(212,132,106,0.14)] hover:bg-[rgba(212,132,106,0.22)] text-[#D4846A] border border-[#D4846A]/40 font-semibold",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-[12px] rounded-[6px]",
  md: "px-[18px] py-[10px] text-[13px] rounded-[8px]",
  lg: "px-6 py-3 text-[14px] rounded-[8px]",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-sans transition-[transform,background-color,border-color,color] duration-150 enabled:active:duration-[90ms] ease-[cubic-bezier(0.2,0,0,1)] enabled:active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A794C8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161A14] disabled:opacity-40 disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
}

export default Button;
