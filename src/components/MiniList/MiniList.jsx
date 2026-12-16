import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import styles from './MiniList.module.css';
import { FiPlus, FiTrash2 } from "react-icons/fi";

const MiniList = ({
  children,
  id,
  subtitle01 = 'empty',
  subtitle02 = '',
  onClick,
  onDelete,
  deleteLabel = 'Delete list',
  type = 'default',
  textNewList,
}) => {
  const isNewList = type === 'newlist';

  if (isNewList) {
    return (
      <Link to={`/lists/${id}`} onClick={onClick}
        className={`${styles.mainScreenContainer} ${styles.newList}`}>
        <div className={styles.listHeader}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-around", gap: "5px" }}>
            <span>{textNewList}</span>
            <FiPlus aria-hidden="true" />
          </div>
        </div>
        <div className={styles.listSection}>
          {subtitle01} - <strong>{subtitle02}</strong>
        </div>
      </Link>
    );
  }

  return (
    <div className={styles.wrapper}>
      <Link to={`/lists/${id}`} onClick={onClick} className={styles.mainScreenContainer}>
        <div className={styles.content}>
          <div className={styles.listHeader}>
            {children}
          </div>
          <div className={styles.listSection}>
            {subtitle01} - <strong>{subtitle02}</strong>
          </div>
        </div>
      </Link>
      {onDelete && (
        <button
          type="button"
          className={styles.deleteButton}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDelete();
          }}
          aria-label={deleteLabel}
          title={deleteLabel}
        >
          <FiTrash2 aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

MiniList.propTypes = {
  children: PropTypes.node,
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  subtitle01: PropTypes.string,
  subtitle02: PropTypes.string,
  onClick: PropTypes.func,
  onDelete: PropTypes.func,
  deleteLabel: PropTypes.string,
  type: PropTypes.string,
  textNewList: PropTypes.string,
};

export default MiniList;
