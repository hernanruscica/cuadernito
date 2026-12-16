import { useEffect } from "react";
import PropTypes from "prop-types";
import styles from "./AddItemButton.module.css";
import { FiPlusCircle } from "react-icons/fi";

const AddItemButton = ({ placeholder = "Type a new item", value, onChange, onAdd }) => {
  useEffect(() => {
    document.body.classList.add('cuadernito-has-add-item');
    return () => document.body.classList.remove('cuadernito-has-add-item');
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      onAdd();
    }
  };

  return (
    <div className={styles.container}>
      <input
        type="text"
        placeholder={placeholder}
        className={styles.input}
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        aria-label={placeholder}
      />
      <button type="button" className={styles.button} onClick={onAdd} aria-label={placeholder}>
        <FiPlusCircle aria-hidden="true" />
      </button>
    </div>
  );
};

AddItemButton.propTypes = {
  placeholder: PropTypes.string,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  onAdd: PropTypes.func.isRequired,
};

export default AddItemButton;
