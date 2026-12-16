import { forwardRef } from "react";
import PropTypes from "prop-types";
import styles from "./RowButtonInput.module.css";

const RowButtonInput = forwardRef(function RowButtonInput(
  { placeholder = "", children, button, textValue = '', handleAction, onFocus, onKeyDown, onBlur },
  ref,
) {
  return (
    <div className={styles.RowButtonInputContainer}>
      <div className={styles.RowButtonInputItem}>
        <input
          type="text"
          maxLength="24"
          placeholder={placeholder}
          value={textValue}
          className={styles.RowButtonInputInput}
          onChange={handleAction}
          onFocus={onFocus}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          ref={ref}
          aria-label={placeholder}
        />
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
};

export default RowButtonInput;
