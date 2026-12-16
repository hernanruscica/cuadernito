import { useState, useRef, useEffect } from "react";
import PropTypes from "prop-types";
import styles from "./ListItem.module.css";
import CheckButton from "../../Buttons/CheckButton";
import NoCheckButton from "../../Buttons/NoCheckButton";
import DragHandIcon from "../../Icons/DragHandIcon";
import CollectionSelectIcon from "../../Icons/CollectionSelectIcon";

function ListItem({
  text,
  id,
  checked,
  toggleChecked,
  onSaveItemName,
  onMoveByKeyboard,
  selected = false,
  onToggleSelect,
  dragLabel = "Drag to reorder",
  reorderLabel = "Reorder item",
  editLabel = "Edit item",
  selectLabel = "Select item",
  deselectLabel = "Deselect item",
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(text);
  const inputRef = useRef(null);
  const skipBlurRef = useRef(false);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleToggleSelection = () => {
    onToggleSelect?.(id);
  };

  const handleStartEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    skipBlurRef.current = false;
    setEditValue(text);
    setIsEditing(true);
  };

  const handleFinishEdit = () => {
    if (skipBlurRef.current) {
      skipBlurRef.current = false;
      return;
    }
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

  const handleHandleKeyDown = (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      e.stopPropagation();
      onMoveByKeyboard?.(id, e.key === "ArrowUp" ? -1 : 1);
    }
  };

  const pillClassName = `${styles.text} ${checked ? styles.checkedText : ""} ${selected ? styles.selectedText : ""}`;
  const dragHandle = (
    <span
      className={styles.dragHandle}
      data-drag-handle="true"
      title={dragLabel}
      role="button"
      tabIndex={0}
      aria-label={reorderLabel}
      onKeyDown={handleHandleKeyDown}
      onClick={(e) => e.stopPropagation()}
    >
      <DragHandIcon />
    </span>
  );

  const selectButton = (
    <button
      type="button"
      className={`${styles.selectButton} ${selected ? styles.selectButtonActive : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        handleToggleSelection();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      aria-pressed={selected}
      title={selected ? deselectLabel : selectLabel}
      aria-label={selected ? deselectLabel : selectLabel}
    >
      <CollectionSelectIcon />
    </button>
  );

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
          {dragHandle}
        </div>
      ) : (
        <div
          className={pillClassName}
          onClick={handleStartEdit}
          title={editLabel}
        >
          <p>{text}</p>
          {selectButton}
          {dragHandle}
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
  onToggleSelect: PropTypes.func,
  dragLabel: PropTypes.string,
  reorderLabel: PropTypes.string,
  editLabel: PropTypes.string,
  selectLabel: PropTypes.string,
  deselectLabel: PropTypes.string,
};

export default ListItem;
