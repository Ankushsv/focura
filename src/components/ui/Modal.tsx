"use client";

import React from "react";

export interface ModalProps {
  open: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  className?: string;
}

export function Modal({
  open,
  onClose,
  children,
  maxWidthClass = "max-w-md",
  className = "",
}: ModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 select-none"
      style={{ backgroundColor: "rgba(22, 26, 20, 0.55)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} rounded-[12px] border border-[#3E4839] bg-[#1F241C] p-6 shadow-[0_8px_24px_rgba(0,0,0,0.28)] ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export default Modal;
