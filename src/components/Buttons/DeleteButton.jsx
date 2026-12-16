import PropTypes from "prop-types";
import styles from './button.module.css';
import { FiTrash2 } from "react-icons/fi";

function DeleteButton({ onClick, ariaLabel = null, type = "button" }) {
  return (
    <button type={type} className={styles.button} onClick={onClick} aria-label={ariaLabel || undefined}>
      <FiTrash2 aria-hidden="true" />
    </button>
  );
}

DeleteButton.propTypes = {
  onClick: PropTypes.func,
  ariaLabel: PropTypes.string,
  type: PropTypes.oneOf(["button", "submit", "reset"]),
};

export default DeleteButton;
