import PropTypes from "prop-types";
import styles from "./ModalButton.module.css";

const ModalButton = ({ text = "", children, onClickHandler = null, type = "button", disabled = false, ariaLabel = null }) => {
  return (
    <button
      type={type}
      className={styles.NavBarBtn}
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
};

export default ModalButton;
