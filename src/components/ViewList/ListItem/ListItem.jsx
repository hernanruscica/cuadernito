import { useState, useRef, useEffect } from "react";
import PropTypes from "prop-types";
import styles from "./ListItem.module.css";
import CheckButton from "../../Buttons/CheckButton";
import NoCheckButton from "../../Buttons/NoCheckButton";

const LONG_PRESS_MS = 450;
const MOVE_TOLERANCE_PX = 8;

function ListItem({
  text,
  id,
  checked,
  toggleChecked,
  onSaveItemName,
  onMoveByKeyboard,
  selected = false,
  selectionMode = false,
  onToggleSelect,
  onEnterSelection,
  reorderLabel = "Reorder item",
  editLabel = "Edit item",
  selectLabel = "Select item",
  deselectLabel = "Deselect item",
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(text);
  const inputRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const longPressTriggeredRef = useRef(false);
  const pointerStartRef = useRef(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
  }, []);

  const handleToggleSelection = () => {
    onToggleSelect?.(id);
  };

  const handleStartEdit = () => {
    setEditValue(text);
    setIsEditing(true);
  };

  const handleFinishEdit = () => {
    if (editValue.trim() !== "" && editValue !== text) {
      onSaveItemName(id, editValue.trim());
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditValue(text);
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      handleFinishEdit();
    } else if (e.key === "Escape") {
      handleCancelEdit();
    }
  };

  const handlePillClick = () => {
    // A long press already opened selection mode: ignore the click it generates.
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    if (selectionMode) {
      handleToggleSelection();
    } else {
      handleStartEdit();
    }
  };

  const handlePillKeyDown = (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.shiftKey) {
      e.preventDefault();
      onEnterSelection?.(id);
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (selectionMode) handleToggleSelection();
      else handleStartEdit();
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      e.stopPropagation();
      onMoveByKeyboard?.(id, e.key === "ArrowUp" ? -1 : 1);
    }
  };

  const handlePointerDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    longPressTriggeredRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    clearLongPressTimer();
    longPressTimerRef.current = setTimeout(() => {
      longPressTimerRef.current = null;
      if (document.body.classList.contains("cuadernito-is-dragging")) return;
      longPressTriggeredRef.current = true;
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate(10);
        } catch {
          // Haptics are optional; ignore browsers that reject the call.
        }
      }
      onEnterSelection?.(id);
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (e) => {
    const start = pointerStartRef.current;
    if (!start) return;
    const distance = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (distance > MOVE_TOLERANCE_PX) clearLongPressTimer();
  };

  const handlePointerEnd = () => {
    pointerStartRef.current = null;
    clearLongPressTimer();
  };

  const pillClassName = `${styles.text} ${checked ? styles.checkedText : ""} ${selected ? styles.selectedText : ""}`;
  const pillLabel = selectionMode
    ? (selected ? deselectLabel : selectLabel)
    : editLabel;

  return (
    <div
      className={`${styles.listItem} ${checked ? styles.checked : ""} ${selected ? styles.selected : ""}`}
      data-item-id={id}
    >
      {isEditing ? (
        <div className={pillClassName}>
          <textarea
            ref={inputRef}
            value={editValue}
            rows={2}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleFinishEdit}
            onKeyDown={handleKeyDown}
            onPointerDown={(e) => e.stopPropagation()}
            className={styles.editInput}
            aria-label={editLabel}
          />
        </div>
      ) : (
        <div
          className={pillClassName}
          role="button"
          tabIndex={0}
          aria-pressed={selectionMode ? selected : undefined}
          aria-label={pillLabel}
          aria-description={reorderLabel}
          aria-keyshortcuts="Shift+Enter"
          title={pillLabel}
          onClick={handlePillClick}
          onKeyDown={handlePillKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerLeave={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <p>{text}</p>
        </div>
      )}

      <button
        type="button"
        className={styles.checkbox}
        onClick={() => toggleChecked(id)}
        aria-pressed={checked}
        aria-label={text}
      >
        {checked ? <CheckButton /> : <NoCheckButton />}
      </button>
    </div>
  );
}

ListItem.propTypes = {
  text: PropTypes.string.isRequired,
  id: PropTypes.string.isRequired,
  checked: PropTypes.bool,
  toggleChecked: PropTypes.func.isRequired,
  onSaveItemName: PropTypes.func.isRequired,
  onMoveByKeyboard: PropTypes.func,
  selected: PropTypes.bool,
  selectionMode: PropTypes.bool,
  onToggleSelect: PropTypes.func,
  onEnterSelection: PropTypes.func,
  reorderLabel: PropTypes.string,
  editLabel: PropTypes.string,
  selectLabel: PropTypes.string,
  deselectLabel: PropTypes.string,
};

export default ListItem;
