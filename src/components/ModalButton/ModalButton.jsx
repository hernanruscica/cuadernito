import PropTypes from "prop-types";
import styles from "./ModalButton.module.css";

const ModalButton = ({ text = "", children, onClickHandler = null, type = "button", disabled = false, ariaLabel = null, danger = false }) => {
  return (
    <button
      type={type}
      className={`${styles.NavBarBtn} ${danger ? styles.danger : ""}`}
      onClick={onClickHandler}
      disabled={disabled}
      aria-label={ariaLabel || undefined}
    >
      {children}
      {text}
    </button>
  );
};

ModalButton.propTypes = {
  text: PropTypes.string,
  children: PropTypes.node,
  onClickHandler: PropTypes.func,
  type: PropTypes.oneOf(["button", "submit", "reset"]),
  disabled: PropTypes.bool,
  ariaLabel: PropTypes.string,
  danger: PropTypes.bool,
};

export default ModalButton;
