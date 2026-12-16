import { useContext, useEffect, useId, useState } from 'react';
import PropTypes from 'prop-types';
import { FiTag, FiXCircle } from 'react-icons/fi';
import Modal from './Modal';
import ModalButton from '../ModalButton/ModalButton';
import { DataContext } from '../../context/DataContext';
import './Modal.css';
import styles from './ModalMoveItemsToCategory.module.css';

export const ModalMoveItemsToCategory = ({
  isOpen,
  onClose,
  listId,
  categories = [],
  selectedCount = 0,
  onMove,
}) => {
  const { translations, userSettings, categoriesColors, addListCategory, addToast } = useContext(DataContext);
  const lang = userSettings.language || 'es';
  const titleId = useId();
  const newCategoryInputId = `${titleId}-new-category`;
  const newCategoryToggleId = `${titleId}-toggle-new`;

  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [selectedColor, setSelectedColor] = useState(categoriesColors[1]);
  const [selectedColorId, setSelectedColorId] = useState('1');

  useEffect(() => {
    if (isOpen) {
      setShowNewCategory(false);
      setNewCategoryName('');
      const defaultKey = categoriesColors[1] !== undefined ? '1' : String(Object.keys(categoriesColors)[0] ?? '0');
      setSelectedColorId(defaultKey);
      setSelectedColor(categoriesColors[defaultKey]);
    }
  }, [isOpen, categoriesColors]);

  const catName = (cat) => (lang === 'en' ? (cat.nameEn || cat.name) : cat.name);
  const sortedCategories = [...categories].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const colorLabel = (index) => translations.colorLabel.replace('{index}', String(index + 1));

  const handleSelect = (categoryId) => {
    onMove?.(categoryId);
  };

  const handleClickNewCatColor = ({ key, data }) => {
    setSelectedColorId(key);
    setSelectedColor(data);
  };

  const handleCreateCategory = async () => {
    if (newCategoryName.trim() === '' || !listId) return;
    const newCatData = {
      name: newCategoryName.trim(),
      ...(lang === 'en' ? { nameEn: newCategoryName.trim() } : {}),
      colorId: selectedColorId,
    };
    try {
      const createdCategory = await addListCategory(listId, newCatData);
      addToast(translations.toastCategoryCreated);
      setShowNewCategory(false);
      setNewCategoryName('');
      handleSelect(createdCategory.id);
    } catch (error) {
      console.error('No se pudo crear la categoría:', error);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} labelledBy={titleId}>
      <p id={titleId} className="modal-content-paragraph">{translations.moveToCategoryTitle}</p>
      <p className={styles.info}>
        {translations.selectedCountLabel.replace('{count}', String(selectedCount))}
      </p>
      <div className={styles.options}>
        {sortedCategories.map((category) => (
          <button
            key={category.id}
            type="button"
            className={styles.option}
            style={{ backgroundColor: categoriesColors[category.colorId] || '#fff' }}
            onClick={() => handleSelect(category.id)}
          >
            <FiTag aria-hidden="true" />
            <span className={styles.optionText}>{catName(category)}</span>
          </button>
        ))}
      </div>

      <label className={styles.newCategoryLabel} htmlFor={newCategoryToggleId}>
        {translations.createNewCategoryAnswer}
        <input
          id={newCategoryToggleId}
          type="checkbox"
          checked={showNewCategory}
          className={styles.newCategoryCheckbox}
          onChange={() => setShowNewCategory(!showNewCategory)}
          aria-label={translations.createNewCategoryAnswer}
        />
      </label>

      {showNewCategory && (
        <div className={styles.newCategoryWrapper}>
          <label className={styles.newCategoryInputLabel} htmlFor={newCategoryInputId}>
            {translations.inputNewCategoryNamePlaceholder}
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id={newCategoryInputId}
              className={styles.newCategoryInput}
              type="text"
              placeholder={translations.inputNewCategoryNamePlaceholder}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              style={{ backgroundColor: selectedColor }}
            />
            <FiTag className={styles.newCategoryInputIcon} aria-hidden="true" />
          </div>

          <div className={styles.newCategoryColors}>
            {Object.entries(categoriesColors).map(([key, data], colorIndex) => (
              <button
                key={key}
                type="button"
                className={styles.newCategoryColorBtn}
                style={{
                  backgroundColor: data,
                  border: selectedColorId === key ? '2px solid #333' : 'none',
                }}
                onClick={() => handleClickNewCatColor({ key, data })}
                aria-label={colorLabel(colorIndex)}
                title={colorLabel(colorIndex)}
                aria-pressed={selectedColorId === key}
              />
            ))}
          </div>
          <button
            type="button"
            className={styles.newCategoryCreateBtn}
            onClick={handleCreateCategory}
          >
            {translations.createNewCategoryButton}
          </button>
        </div>
      )}

      <div className="buttons-container">
        <ModalButton onClickHandler={onClose} text={translations.cancelButton}>
          <FiXCircle />
        </ModalButton>
      </div>
    </Modal>
  );
};

ModalMoveItemsToCategory.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  listId: PropTypes.string,
  categories: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
    nameEn: PropTypes.string,
    colorId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    position: PropTypes.number,
  })),
  selectedCount: PropTypes.number,
  onMove: PropTypes.func,
};
