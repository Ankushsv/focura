"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

export interface ModalProps {
  open: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
  backdropClassName?: string;
  className?: string;
}

export function Modal({
  open,
  onClose,
  children,
  maxWidthClass = "max-w-md",
  zIndexClass = "z-[100]",
  backdropClassName = "",
  className = "",
}: ModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-4 select-none`}
        >
          {/* Scrim: flat translucent fade only (avoids Windows/Electron Viz blur readback stutter) */}
          <motion.div
            key="modal-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: "none" }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className={`absolute inset-0 bg-[#161A14]/75 ${backdropClassName}`}
            onClick={() => open && onClose?.()}
            aria-hidden="true"
          />

          {/* Dialog panel: opaque surface, unscaled vertical settle */}
          <motion.div
            key="modal-panel"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4, pointerEvents: "none" }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className={`relative z-10 w-full ${maxWidthClass} rounded-[12px] border border-[#3E4839] bg-[#1F241C] p-6 shadow-[0_8px_24px_rgba(0,0,0,0.28)] ${className}`}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export default Modal;
