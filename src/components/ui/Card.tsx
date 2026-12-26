import React from "react";

export type CardVariant = "surface" | "muted" | "hero";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  surface: "bg-[#1F241C] border border-[#2F372B] rounded-[12px]",
  muted: "bg-[#282F24] border border-[#2F372B] rounded-[10px]",
  hero: "bg-[#1F241C] border border-[#3E4839] rounded-[12px]",
};

export function Card({ variant = "surface", className = "", style, ...props }: CardProps) {
  const mergedStyle =
    variant === "hero"
      ? { background: "linear-gradient(135deg, #242B20 0%, #1F241C 65%)", ...style }
      : style;
  return (
    <div
      className={`${VARIANT_CLASSES[variant]} ${className}`}
      style={mergedStyle}
      {...props}
    />
  );
}

export default Card;
