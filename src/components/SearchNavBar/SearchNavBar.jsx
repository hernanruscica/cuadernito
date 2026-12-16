import { useContext } from 'react';
import PropTypes from 'prop-types';
import { FiArrowDown, FiArrowUp, FiEye, FiEyeOff } from 'react-icons/fi';
import styles from './SearchNavBar.module.css';
import SearchListButton from '../SearchListButton/SearchListButton';
import { DataContext } from "../../context/DataContext";

const SORT_OPTIONS = [
  { key: 'createdAt', descKey: 'sortNewest', ascKey: 'sortOldest' },
  { key: 'items', descKey: 'sortMostItems', ascKey: 'sortLeastItems' },
  { key: 'completion', descKey: 'sortMostCompleted', ascKey: 'sortLeastCompleted' },
];

const SearchNavBar = ({
  value,
  onChange,
  listsQty,
  sortKey,
  sortDirection,
  onSortChange,
  hideCompleted = false,
  onToggleHideCompleted,
}) => {
  const { translations } = useContext(DataContext);
  const resultsText = translations.listsFoundLabel.replace('{count}', String(listsQty));

  const renderSortButton = (option) => {
    const isActive = sortKey === option.key;
    const isDescending = isActive ? sortDirection === 'desc' : true;
    const label = translations[isDescending ? option.descKey : option.ascKey];
    return (
      <button
        key={option.key}
        type="button"
        className={`${styles.sortButton} ${isActive ? styles.sortButtonActive : ''}`}
        aria-pressed={isActive}
        onClick={() => onSortChange?.(option.key)}
      >
        <span>{label}</span>
        {isActive && (sortDirection === 'desc'
          ? <FiArrowDown aria-hidden="true" />
          : <FiArrowUp aria-hidden="true" />)}
      </button>
    );
  };

  return (
    <div className={styles.MainContainer}>
      <div className={styles.SearchNavBarButtons}>
        <SearchListButton value={value} onChange={onChange} placeholder={translations.inputSearchList} />
      </div>
      <div className={styles.SearchNavBarResults}>
        <p>{resultsText}</p>
      </div>
      <div className={styles.sortSection}>
        <p className={styles.sortLabel}>{translations.sortLabel}</p>
        <div className={styles.sortBar} role="group" aria-label={translations.sortLabel}>
          <div className={styles.sortRow}>
            {renderSortButton(SORT_OPTIONS[0])}
            {renderSortButton(SORT_OPTIONS[1])}
          </div>
          <div className={styles.sortRow}>
            {renderSortButton(SORT_OPTIONS[2])}
            <button
              type="button"
              className={`${styles.sortButton} ${hideCompleted ? styles.sortButtonActive : ''}`}
              aria-pressed={hideCompleted}
              aria-label={hideCompleted ? translations.showCompletedLabel : translations.hideCompletedLabel}
              title={hideCompleted ? translations.showCompletedLabel : translations.hideCompletedLabel}
              onClick={() => onToggleHideCompleted?.()}
            >
              <span>{translations.completedFilterLabel}</span>
              {hideCompleted
                ? <FiEye aria-hidden="true" className={styles.eyeIcon} />
                : <FiEyeOff aria-hidden="true" className={styles.eyeIcon} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

SearchNavBar.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  listsQty: PropTypes.number.isRequired,
  sortKey: PropTypes.oneOf(['createdAt', 'completion', 'items']),
  sortDirection: PropTypes.oneOf(['asc', 'desc']),
  onSortChange: PropTypes.func,
  hideCompleted: PropTypes.bool,
  onToggleHideCompleted: PropTypes.func,
};

export default SearchNavBar;
