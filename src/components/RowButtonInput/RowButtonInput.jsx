import { forwardRef } from "react";
import PropTypes from "prop-types";
import styles from "./RowButtonInput.module.css";

const RowButtonInput = forwardRef(function RowButtonInput(
  { placeholder = "", children, button, textValue = '', handleAction, onFocus, onKeyDown, onBlur, multiline = false },
  ref,
) {
  const fieldClassName = `${styles.RowButtonInputInput} ${multiline ? styles.RowButtonInputTextarea : ''}`;

  return (
    <div className={styles.RowButtonInputContainer}>
      <div className={styles.RowButtonInputItem}>
        {multiline ? (
          <textarea
            rows={2}
            placeholder={placeholder}
            value={textValue}
            className={fieldClassName}
            onChange={handleAction}
            onFocus={onFocus}
            onKeyDown={onKeyDown}
            onBlur={onBlur}
            ref={ref}
            aria-label={placeholder}
          />
        ) : (
          <input
            type="text"
            placeholder={placeholder}
            value={textValue}
            className={fieldClassName}
            onChange={handleAction}
            onFocus={onFocus}
            onKeyDown={onKeyDown}
            onBlur={onBlur}
            ref={ref}
            aria-label={placeholder}
          />
        )}
        {button}
      </div>
      {children && <div className={styles.RowButtonInputItem}>{children}</div>}
    </div>
  );
});

RowButtonInput.propTypes = {
  placeholder: PropTypes.string,
  children: PropTypes.node,
  button: PropTypes.node,
  textValue: PropTypes.string,
  handleAction: PropTypes.func,
  onFocus: PropTypes.func,
  onKeyDown: PropTypes.func,
  onBlur: PropTypes.func,
  multiline: PropTypes.bool,
};

export default RowButtonInput;
