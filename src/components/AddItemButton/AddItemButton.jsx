import PropTypes from "prop-types";
import styles from "./AddItemButton.module.css";
import { FiPlusCircle } from "react-icons/fi";
import { RowNormal } from "../RowNormal/RowNormal";

const AddItemButton = ({ placeholder = "Type a new item", value, onChange, onAdd }) => {
  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      onAdd();
    }
  };

  return (
    <RowNormal>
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
    </RowNormal>
  );
};

AddItemButton.propTypes = {
  placeholder: PropTypes.string,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  onAdd: PropTypes.func.isRequired,
};

export default AddItemButton;
