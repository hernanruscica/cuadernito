import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import "./Toast.css";

const ToastItem = ({ toast, onClose, closeLabel }) => {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!toast.duration || toast.duration <= 0 || paused) return undefined;
    const timer = setTimeout(() => {
      onClose(toast.id);
    }, toast.duration);
    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, paused, onClose]);

  const handleAction = async () => {
    try {
      await toast.onAction?.();
    } catch (error) {
      console.error("No se pudo ejecutar la acción del toast:", error);
    } finally {
      onClose(toast.id);
    }
  };

  return (
    <div
      className={`toast ${toast.actionLabel ? "toast-with-action" : ""}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <span className="toast-message">{toast.message}</span>
      {toast.actionLabel && typeof toast.onAction === "function" && (
        <button type="button" className="toast-action" onClick={handleAction}>
          {toast.actionLabel}
        </button>
      )}
      {toast.dismissible && (
        <button
          type="button"
          className="toast-dismiss"
          onClick={() => onClose(toast.id)}
          aria-label={closeLabel}
          title={closeLabel}
        >
          ×
        </button>
      )}
    </div>
  );
};

ToastItem.propTypes = {
  toast: PropTypes.shape({
    id: PropTypes.string.isRequired,
    message: PropTypes.string,
    duration: PropTypes.number,
    actionLabel: PropTypes.string,
    onAction: PropTypes.func,
    dismissible: PropTypes.bool,
    position: PropTypes.oneOf(["top", "bottom"]),
  }).isRequired,
  onClose: PropTypes.func.isRequired,
  closeLabel: PropTypes.string,
};

ToastItem.defaultProps = {
  closeLabel: "Close",
};

const Toast = ({ messages, onClose, closeLabel = "Close" }) => {
  const topMessages = messages.filter((toast) => toast.position !== "bottom");
  const bottomMessages = messages.filter((toast) => toast.position === "bottom");

  const renderGroup = (group, position) => (
    <div
      className={`toast-container toast-container--${position}`}
      aria-live="polite"
      aria-atomic="false"
    >
      {group.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onClose={onClose} closeLabel={closeLabel} />
      ))}
    </div>
  );

  return (
    <>
      {topMessages.length > 0 && renderGroup(topMessages, "top")}
      {bottomMessages.length > 0 && renderGroup(bottomMessages, "bottom")}
    </>
  );
};

Toast.propTypes = {
  messages: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired })).isRequired,
  onClose: PropTypes.func.isRequired,
  closeLabel: PropTypes.string,
};

export default Toast;
