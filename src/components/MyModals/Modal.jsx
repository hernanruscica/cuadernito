import { useContext, useEffect, useId, useRef } from "react";
import PropTypes from "prop-types";
import { FiXCircle } from "react-icons/fi";
import { DataContext } from "../../context/DataContext";
import "./Modal.css";

const modalStack = [];
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

const isVisible = (element) => {
  if (!element || element.hidden) return false;
  if (element.closest("[hidden], [inert]")) return false;
  const style = window.getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden";
};

const getFocusableElements = (container) => {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(isVisible);
};

const Modal = ({ isOpen, onClose, children, labelledBy = null, ariaLabel = null, closeLabel = null }) => {
  const contentRef = useRef(null);
  const dialogId = useId();
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const context = useContext(DataContext);
  const resolvedCloseLabel = closeLabel || context?.translations?.toastCloseLabel || "Close";

  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;

    const content = contentRef.current;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modalStack.push(dialogId);

    const focusInitialElement = () => {
      if (!content) return;
      const customTarget = content.querySelector("[data-autofocus]");
      const fields = Array.from(content.querySelectorAll(
        "input:not([disabled]):not([type='hidden']), select:not([disabled]), textarea:not([disabled])",
      )).filter(isVisible);
      const focusables = getFocusableElements(content);
      const preferred = focusables.find((element) => !element.classList.contains("close-button"));
      const target = customTarget
        || fields[0]
        || preferred
        || focusables[0]
        || content;

      // While the opening transition is still settling, inner controls can
      // temporarily inherit visibility:hidden. Keep polling briefly so focus
      // does not fall back to the close button or stay outside the dialog.
      if (!customTarget && fields.length === 0 && !preferred && attempts < 12) {
        attempts += 1;
        frameId = requestAnimationFrame(focusInitialElement);
        return;
      }

      target.focus({ preventScroll: true });
    };

    let attempts = 0;
    let frameId = requestAnimationFrame(focusInitialElement);

    const handleKeyDown = (event) => {
      if (modalStack[modalStack.length - 1] !== dialogId) return;

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== "Tab") return;
      const focusables = getFocusableElements(content);
      if (focusables.length === 0) {
        event.preventDefault();
        content?.focus({ preventScroll: true });
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (!content?.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener("keydown", handleKeyDown, true);
      const index = modalStack.lastIndexOf(dialogId);
      if (index !== -1) modalStack.splice(index, 1);
      const previousFocus = previousFocusRef.current;
      if (previousFocus && document.contains(previousFocus) && typeof previousFocus.focus === "function") {
        previousFocus.focus({ preventScroll: true });
      }
      previousFocusRef.current = null;
    };
  }, [isOpen, dialogId]);

  const handleBackdropClick = () => {
    if (isOpen) onCloseRef.current?.();
  };

  return (
    <div
      className={`modal-backdrop ${isOpen ? "show" : ""}`}
      onClick={handleBackdropClick}
      aria-hidden={isOpen ? undefined : "true"}
      inert={isOpen ? undefined : ""}
    >
      <div
        ref={contentRef}
        className={`modal-content ${isOpen ? "slide-in" : "slide-out"}`}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy || undefined}
        aria-label={labelledBy ? undefined : (ariaLabel || "Cuadernito")}
        tabIndex={-1}
      >
        <button
          type="button"
          className="close-button"
          onClick={() => onCloseRef.current?.()}
          aria-label={resolvedCloseLabel}
          title={resolvedCloseLabel}
        >
          <FiXCircle aria-hidden="true" />
        </button>

        {children}
      </div>
    </div>
  );
};

Modal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  children: PropTypes.node,
  labelledBy: PropTypes.string,
  ariaLabel: PropTypes.string,
  closeLabel: PropTypes.string,
};

export default Modal;
