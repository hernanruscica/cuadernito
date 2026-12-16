import { useContext, useEffect, useId, useState } from 'react';
import PropTypes from 'prop-types';
import { FiEdit2, FiTag, FiXCircle } from 'react-icons/fi';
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
  const {
    translations,
    userSettings,
    categoriesColors,
    addListCategory,
    editListCategory,
    addToast,
  } = useContext(DataContext);
  const lang = userSettings.language || 'es';
  const titleId = useId();
  const newCategoryInputId = `${titleId}-new-category`;

  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [selectedColor, setSelectedColor] = useState(categoriesColors[1]);
  const [selectedColorId, setSelectedColorId] = useState('1');

  const editingCategory = editingCategoryId
    ? categories.find((category) => category.id === editingCategoryId) || null
    : null;

  const getDefaultColorKey = () => (
    categoriesColors[1] !== undefined ? '1' : String(Object.keys(categoriesColors)[0] ?? '0')
  );

  useEffect(() => {
    if (isOpen) {
      setEditingCategoryId(null);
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

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setNewCategoryName('');
    const defaultKey = getDefaultColorKey();
    setSelectedColorId(defaultKey);
    setSelectedColor(categoriesColors[defaultKey]);
  };

  const handleStartEdit = (category) => {
    if (editingCategoryId === category.id) {
      resetCategoryForm();
      return;
    }
    const colorKey = String(category.colorId ?? getDefaultColorKey());
    setEditingCategoryId(category.id);
    setNewCategoryName(catName(category));
    setSelectedColorId(colorKey);
    setSelectedColor(categoriesColors[colorKey] ?? categoriesColors[getDefaultColorKey()]);
  };

  const handleCreateCategory = async () => {
    const name = newCategoryName.trim();
    if (name === '' || !listId) return;

    if (editingCategory) {
      const updates = { colorId: selectedColorId };
      if (lang === 'en') {
        updates.nameEn = name;
      } else {
        updates.name = name;
      }
      try {
        await editListCategory(listId, editingCategory.id, updates);
        addToast(translations.toastCategoryEdited);
        resetCategoryForm();
        handleSelect(editingCategory.id);
      } catch (error) {
        console.error('No se pudo editar la categoría:', error);
      }
      return;
    }

    const normalizedName = name.toLowerCase();
    const existingCategory = categories.find((cat) => (
      (cat.name || '').trim().toLowerCase() === normalizedName
      || (cat.nameEn || '').trim().toLowerCase() === normalizedName
    ));

    if (existingCategory) {
      setNewCategoryName('');
      handleSelect(existingCategory.id);
      return;
    }

    const newCatData = {
      name,
      ...(lang === 'en' ? { nameEn: name } : {}),
      colorId: selectedColorId,
    };
    try {
      const createdCategory = await addListCategory(listId, newCatData);
      addToast(translations.toastCategoryCreated);
      setNewCategoryName('');
      handleSelect(createdCategory.id);
    } catch (error) {
      console.error('No se pudo crear la categoría:', error);
    }
  };

  const handleNewCategoryKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleCreateCategory();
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
          <div key={category.id} className={styles.optionRow}>
            <button
              type="button"
              className={styles.option}
              style={{ backgroundColor: categoriesColors[category.colorId] || '#fff' }}
              onClick={() => handleSelect(category.id)}
            >
              <FiTag aria-hidden="true" />
              <span className={styles.optionText}>{catName(category)}</span>
            </button>
            {!category.isSystem && String(category.id) !== '0' && (
              <button
                type="button"
                className={styles.editCategoryBtn}
                onClick={() => handleStartEdit(category)}
                aria-label={`${translations.editCategoryTitle}: ${catName(category)}`}
                title={translations.editCategoryTitle}
                aria-pressed={editingCategoryId === category.id}
              >
                <FiEdit2 aria-hidden="true" />
              </button>
            )}
          </div>
        ))}

        <div className={styles.newCategoryWrapper}>
          <label className={styles.newCategoryInputLabel} htmlFor={newCategoryInputId}>
            {editingCategory ? translations.editCategoryTitle : translations.newCategoryTitle}
          </label>
          <div className={styles.newCategoryInputWrapper}>
            <FiTag className={styles.newCategoryInputIcon} aria-hidden="true" />
            <input
              id={newCategoryInputId}
              className={styles.newCategoryInput}
              type="text"
              placeholder={translations.inputNewCategoryNamePlaceholder}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={handleNewCategoryKeyDown}
              style={{ backgroundColor: selectedColor }}
            />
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
            disabled={newCategoryName.trim() === ''}
          >
            {editingCategory ? translations.saveAndSelectCategory : translations.createAndSelectCategory}
          </button>
        </div>
      </div>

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
    isSystem: PropTypes.bool,
  })),
  selectedCount: PropTypes.number,
  onMove: PropTypes.func,
};
