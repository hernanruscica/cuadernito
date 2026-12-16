import PropTypes from "prop-types";
import styles from "./CategoryTag.module.css";
import { FiTag } from "react-icons/fi";

const CategoryTag = ({ text = "text", color = "#DDD", onClick = null }) => {
  return (
    <button
      type="button"
      className={styles.button}
      style={{ backgroundColor: color }}
      onClick={onClick}
    >
      <FiTag aria-hidden="true" />
      <span className={styles.text}>
        {text}
      </span>
    </button>
  );
};

CategoryTag.propTypes = {
  text: PropTypes.string,
  color: PropTypes.string,
  onClick: PropTypes.func,
};

export default CategoryTag;
