import PropTypes from "prop-types";
import styles from "./CategoryTag.module.css";
import { FiTag } from "react-icons/fi";

const CategoryTag = ({ text = "text", color = "#DDD", onClick = null, trailing = null }) => {
  const content = (
    <>
      <FiTag aria-hidden="true" />
      <span className={styles.text}>
        {text}
      </span>
    </>
  );

  if (!trailing) {
    return (
      <button
        type="button"
        className={styles.button}
        style={{ backgroundColor: color }}
        onClick={onClick}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={styles.button} style={{ backgroundColor: color }}>
      <button type="button" className={styles.mainButton} onClick={onClick}>
        {content}
      </button>
      {trailing}
    </div>
  );
};

CategoryTag.propTypes = {
  text: PropTypes.string,
  color: PropTypes.string,
  onClick: PropTypes.func,
  trailing: PropTypes.node,
};

export default CategoryTag;
