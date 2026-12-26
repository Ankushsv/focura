import React from "react";

export type BadgeVariant =
  | "lavender"
  | "sage"
  | "sand"
  | "terracotta"
  | "slate"
  | "neutral";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  lavender: "bg-[rgba(167,148,200,0.12)] border-[#A794C8]/30 text-[#D6C7EB]",
  sage: "bg-[rgba(152,168,105,0.12)] border-[#98A869]/35 text-[#98A869]",
  sand: "bg-[rgba(200,174,125,0.12)] border-[#C8AE7D]/35 text-[#C8AE7D]",
  terracotta: "bg-[rgba(212,132,106,0.12)] border-[#D4846A]/35 text-[#D4846A]",
  slate: "bg-[rgba(92,114,142,0.12)] border-[#5C728E]/35 text-[#B4BDB0]",
  neutral: "bg-[#282F24] border-[#2F372B] text-[#B4BDB0]",
};

export function Badge({ variant = "neutral", className = "", ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[12px] font-sans font-semibold ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}

export default Badge;
