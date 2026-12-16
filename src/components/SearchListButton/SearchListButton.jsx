import { useRef, useContext } from "react";
import PropTypes from "prop-types";
import styles from "./SearchListButton.module.css";
import { FiSearch } from "react-icons/fi";
import { DataContext } from "../../context/DataContext";

const SearchListButton = ({ placeholder = "", value, onChange }) => {
  const inputRef = useRef(null);
  const { translations } = useContext(DataContext);

  const handlerClickSearch = () => {
    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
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
        ref={inputRef}
        aria-label={placeholder}
      />
      <button
        type="button"
        className={styles.button}
        onClick={handlerClickSearch}
        aria-label={translations.inputSearchList}
        title={translations.inputSearchList}
      >
        <FiSearch aria-hidden="true" />
      </button>
    </div>
  );
};

SearchListButton.propTypes = {
  placeholder: PropTypes.string,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

export default SearchListButton;
