import { useState, useEffect, useContext, useRef, useId } from 'react';
import PropTypes from 'prop-types';
import ModalButton from '../ModalButton/ModalButton';
import { FiXCircle, FiTag, FiSave, FiEdit2, FiTrash2 } from 'react-icons/fi';
import Modal from './Modal';
import './Modal.css';
import styles from './ModalChangeCategory.module.css';
import { DataContext } from "../../context/DataContext";

export const ModalChangeCategory = ({
  isOpen,
  onClose,
  item,
  listId,
  itemCategory = null,
  setItemCategory,
  onSave,
  listCategories = []
}) => {
  const { translations, addListCategory, editListCategory, deleteListCategory, moveItem, categoriesColors, addToast, addUndoToast, userSettings } = useContext(DataContext);
  const formId = useId();
  const titleId = `${formId}-title`;
  const editTitleId = `${formId}-edit-title`;
  const searchId = `${formId}-search`;
  const newCategoryInputId = `${formId}-new-category`;
  const newCategoryToggleId = `${formId}-toggle-new`;
  const editCategoryInputId = `${formId}-edit-category`;

  const catName = (cat) => {
    const lang = userSettings.language || 'es';
    return lang === 'en' ? (cat.nameEn || cat.name) : cat.name;
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [selectedColor, setSelectedColor] = useState(categoriesColors[0]);
  const [selectedColorId, setSelectedColorId] = useState(categoriesColors[1]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [editingCategory, setEditingCategory] = useState(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [editCategoryColorId, setEditCategoryColorId] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const listRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (showNewCategory && bottomRef.current) {
      setTimeout(() => {
        bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 50);
    }
  }, [showNewCategory]);

  useEffect(() => {
    if (isOpen) {
      setShowNewCategory(false);
      setNewCategoryName('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (itemCategory) {
      setSelectedCategory(itemCategory);
      setSearchTerm('');
    }
  }, [itemCategory]);

  const sortedCategories = searchTerm
  ? listCategories
      .filter((cat) =>
        cat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (cat.nameEn && cat.nameEn.toLowerCase().includes(searchTerm.toLowerCase()))
      )
      .sort((a, b) => catName(a).localeCompare(catName(b)))
  : [...listCategories].sort((a, b) => catName(a).localeCompare(catName(b)));

const currentValid = (selectedCategory && listCategories.some(c => c.id === selectedCategory.id) ? selectedCategory : null)
  || (itemCategory && listCategories.some(c => c.id === itemCategory.id) ? itemCategory : null);
const finalCategories = currentValid
  ? [currentValid, ...sortedCategories.filter(cat => cat.id !== currentValid.id)]
  : sortedCategories;

    const handleClickNewCatColor = ({key, data}) => {
        setSelectedColorId(key);
        setSelectedColor(data);
    }

  const handleCreateCategory = async () => {
    if (newCategoryName.trim() === '') return;
    const lang = userSettings.language || 'es';
    const newCatData = {
      name: newCategoryName.trim(),
      ...(lang === 'en' ? { nameEn: newCategoryName.trim() } : {}),
      colorId: selectedColorId,
    };
    const createdCategory = await addListCategory(listId, newCatData);
    addToast(translations.toastCategoryCreated);
    setSelectedCategory(createdCategory);
    setSearchTerm(catName(createdCategory));
    setShowNewCategory(false);
    setNewCategoryName('');
    setSelectedColorId(categoriesColors[1]);
    setSelectedColor(categoriesColors[1]);
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  };

  const handleSelectCategory = (category) => {
    setSelectedCategory(category);
    setSearchTerm(catName(category));
    setShowNewCategory(false);
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  };

  const handleStartEdit = (category) => {
    setEditingCategory(category);
    setEditCategoryName(catName(category));
    setEditCategoryColorId(category.colorId);
    setShowNewCategory(false);
    setShowEditModal(true);
  };

  const handleCancelEdit = () => {
    setEditingCategory(null);
    setEditCategoryName('');
    setEditCategoryColorId(null);
    setShowEditModal(false);
  };

  const handleSaveEditCategory = async () => {
    if (!editingCategory || editCategoryName.trim() === '') return;
    const lang = userSettings.language || 'es';
    const updates = { colorId: editCategoryColorId };
    if (lang === 'en') {
      updates.nameEn = editCategoryName.trim();
    } else {
      updates.name = editCategoryName.trim();
    }
    await editListCategory(listId, editingCategory.id, updates);
    addToast(translations.toastCategoryEdited);
    setSelectedCategory({ ...editingCategory, ...updates });
    setSearchTerm(editCategoryName.trim());
    handleCancelEdit();
  };

  const getDefaultCategory = () =>
    listCategories.find(c => c.isSystem) || listCategories[0] || { id: '', name: translations.noCategory, nameEn: translations.noCategory, colorId: '0', isSystem: true };

  const handleDeleteCategory = async () => {
    if (!editingCategory || editingCategory.isSystem) return;
    const result = await deleteListCategory(listId, editingCategory.id);
    if (result?.undo) {
      addUndoToast(translations.toastCategoryDeleted, result.undo);
    } else {
      addToast(translations.toastCategoryDeleted);
    }
    const defaultCategory = getDefaultCategory();
    if (selectedCategory && selectedCategory.id === editingCategory.id) {
      setSelectedCategory(defaultCategory);
      setSearchTerm('');
    }
    if (itemCategory && itemCategory.id === editingCategory.id && setItemCategory) {
      setItemCategory(defaultCategory);
    }
    handleCancelEdit();
  };

  const updateData = async () => {
    if (!item || !selectedCategory) return;
    try {
      if (item.categoryId !== selectedCategory.id) {
        const result = await moveItem(listId, item.id, selectedCategory.id);
        if (result?.undo) {
          addUndoToast(translations.toastCategoryChanged, result.undo);
        } else {
          addToast(translations.toastCategoryChanged);
        }
      } else {
        addToast(translations.toastCategoryChanged);
      }
      if (setItemCategory) setItemCategory(selectedCategory);
    } catch (error) {
      console.error('No se pudo cambiar la categoría del item:', error);
      addToast(translations.toastMoveError);
    }
  }

  const handleSave = async () => {
    if (!selectedCategory) {
      onClose();
      return;
    }
    if (onSave) {
      await onSave(selectedCategory);
    } else {
      await updateData();
    }
    onClose();
  };

const handleChangeSearchTerm = (e) => {
    setSearchTerm(e.target.value)
    if (listRef.current) {
        listRef.current.scrollTop = 0;
      }
}

  const currentCategory = currentValid;
  const colorLabel = (index) => translations.colorLabel.replace('{index}', String(index + 1));

  return (
    <>
    <Modal isOpen={isOpen} onClose={onClose} labelledBy={titleId}>
      <p id={titleId} className="modal-content-paragraph">{translations.changeCategoryTitle}</p>

      <label className={styles.modalChangeCatLabelSearch} htmlFor={searchId}>{translations.searchCategoryPlaceholder}</label>
      <input
        id={searchId}
        className={styles.modalChangeCatInput}
        type="text"
        placeholder={translations.searchCategoryPlaceholder}
        value={searchTerm}
        onChange={handleChangeSearchTerm}
      />

      <ul className={styles.modalChangeCatCategoriesDropdown} ref={listRef}>
        {finalCategories.map((category, index) => (
          <li
            key={category.id || index}
            style={{
              backgroundColor: categoriesColors[category.colorId],
              border:
                currentCategory && category.id === currentCategory.id
                  ? '3px solid black'
                  : 'none',
            }}
          >
            <button
              type="button"
              className={styles.categorySelectBtn}
              onClick={() => handleSelectCategory(category)}
              aria-pressed={!!(currentCategory && category.id === currentCategory.id)}
            >
              <FiTag aria-hidden="true" />
              <span style={{ flex: 1 }}>{catName(category)}</span>
            </button>
            {!category.isSystem && String(category.id) !== '0' && (
              <button
                type="button"
                className={styles.editCatBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  handleStartEdit(category);
                }}
                aria-label={`${translations.editCategoryTitle}: ${catName(category)}`}
                title={translations.editCategoryTitle}
              >
                <FiEdit2 aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>

      {showEditModal && editingCategory && (
        <Modal isOpen={showEditModal} onClose={handleCancelEdit} labelledBy={editTitleId}>
          <p id={editTitleId} className="modal-content-paragraph">{translations.editCategoryTitle}</p>

          <label className={styles.modalChangeCatLabelSearch} htmlFor={editCategoryInputId}>{translations.categoryNameLabel}</label>
          <div style={{ position: 'relative' }}>
            <input
              id={editCategoryInputId}
              className={styles.modalChangeCatEditInput}
              type="text"
              value={editCategoryName}
              onChange={(e) => setEditCategoryName(e.target.value)}
              style={{ backgroundColor: categoriesColors[editCategoryColorId] }}
            />
            <FiTag className={styles.modalChangeCatNewInputIcon} aria-hidden="true" />
          </div>

          <div className={styles.modalChangeCatColors}>
            {Object.entries(categoriesColors).map(([key, data], colorIndex) => (
              <button
                key={key}
                type="button"
                className={styles.modalChangeCatColorBtn}
                style={{
                  backgroundColor: data,
                  border: editCategoryColorId == key ? '2px solid #333' : 'none',
                }}
                onClick={() => setEditCategoryColorId(key)}
                aria-label={colorLabel(colorIndex)}
                title={colorLabel(colorIndex)}
                aria-pressed={editCategoryColorId == key}
              />
            ))}
          </div>
          <div className={styles.modalChangeCatEditButtons}>
            <button
              type="button"
              className={styles.modalChangeCatCreateBtn}
              onClick={handleSaveEditCategory}
            >
              {translations.editCategorySaveButton}
            </button>
            <button
              type="button"
              className={styles.modalChangeCatDeleteBtn}
              onClick={handleDeleteCategory}
            >
              <FiTrash2 aria-hidden="true" /> {translations.editCategoryDeleteButton}
            </button>
          </div>
        </Modal>
      )}

      <label className={styles.modalChangeCatLabel} htmlFor={newCategoryToggleId}>
        {translations.createNewCategoryAnswer}
        <input
          id={newCategoryToggleId}
          type="checkbox"
          checked={showNewCategory}
          className={styles.modalChangeCatLabelCheckbox}
          onChange={() => setShowNewCategory(!showNewCategory)}
          aria-label={translations.createNewCategoryAnswer}
        />
      </label>

      {showNewCategory && (
        <div className={styles.modalChangeCatNewWrapper}>
          <label className={styles.modalChangeCatLabelSearch} htmlFor={newCategoryInputId}>{translations.inputNewCategoryNamePlaceholder}</label>
          <div style={{ position: 'relative' }}>
            <input
              id={newCategoryInputId}
              className={styles.modalChangeCatNewInput}
              type="text"
              placeholder={translations.inputNewCategoryNamePlaceholder}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              style={{backgroundColor: selectedColor}}
            />
            <FiTag className={styles.modalChangeCatNewInputIcon} aria-hidden="true" />
          </div>

          <div className={styles.modalChangeCatColors}>
            {Object.entries(categoriesColors).map(([key, data], colorIndex) => (
              <button
                key={key}
                type="button"
                className={styles.modalChangeCatColorBtn}
                style={{
                  backgroundColor: data,
                  border: selectedColor === data ? '2px solid #333' : 'none',
                }}
                onClick={() => handleClickNewCatColor({key, data})}
                aria-label={colorLabel(colorIndex)}
                title={colorLabel(colorIndex)}
                aria-pressed={selectedColorId === key}
              />
            ))}
          </div>
          <button
            type="button"
            className={styles.modalChangeCatCreateBtn}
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
        <ModalButton onClickHandler={handleSave} text={translations.rowButtonSave}>
          <FiSave />
        </ModalButton>
      </div>
      <div ref={bottomRef} />
    </Modal>
    </>
  );
};

ModalChangeCategory.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  item: PropTypes.shape({
    id: PropTypes.string.isRequired,
    categoryId: PropTypes.string,
  }),
  listId: PropTypes.string,
  itemCategory: PropTypes.shape({
    id: PropTypes.string,
    name: PropTypes.string,
    nameEn: PropTypes.string,
    colorId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    isSystem: PropTypes.bool,
  }),
  setItemCategory: PropTypes.func,
  onSave: PropTypes.func,
  listCategories: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
    nameEn: PropTypes.string,
    colorId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    isSystem: PropTypes.bool,
  })),
};

