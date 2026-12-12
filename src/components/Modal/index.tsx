import { FocusTrap } from "focus-trap-react";
import type React from "react";
import { useEffect } from "react";
import { createPortal } from "react-dom";

interface IProps {
  children: React.ReactNode;
  isVisible: boolean;
  onClose: () => void;
}

export default function Modal({ children, isVisible, onClose }: IProps) {
  const handleClose = () => {
    onClose();
  };

  // Re-registers on every render (no dependency array), matching the original behaviour.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  if (!isVisible) return null;

  return createPortal(
    <FocusTrap>
      {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: backdrop click to close; Escape is handled above */}
      <div
        className="modal"
        onClick={handleClose}
      >
        {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: stops backdrop clicks from closing the modal */}
        <div
          className="modal__content"
          onClick={(e) => e.stopPropagation()}
        >
          {children}
          <button
            type="button"
            className="modal__close-button"
            onClick={handleClose}
          >
            &times;
          </button>
        </div>
      </div>
    </FocusTrap>,
    document.getElementById("modal") as HTMLElement,
  );
}
