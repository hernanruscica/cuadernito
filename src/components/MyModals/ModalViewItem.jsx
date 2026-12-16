import { useState, useRef, useEffect, useContext, useId } from "react";
import PropTypes from "prop-types";
import { DataContext } from "../../context/DataContext";
import ModalButton from "../ModalButton/ModalButton";
import EditButton from "../Buttons/EditButton";
import { FiTrash2, FiSave   } from "react-icons/fi";
import Modal from './Modal';
import "./Modal.css";
import { ModalConfirm } from "./ModalConfirm";

import { ModalChangeCategory } from "./ModalChangeCategory";
import CategoryTag from "../CategoryTag/CategoryTag";

const ModalViewItem = ({ isOpen, onClose, item, listId, addToast = null }) => {
  const { editItemFromList, deleteItemFromList, translations, categoriesColors, addUndoToast } = useContext(DataContext);
  const titleId = useId();
  const categoryLabelId = `${titleId}-category`;
  const [inputValueName, setInputValueName] = useState('');
  const inputValueNameRef = useRef(null);
  const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] = useState(false);  
  const [isChangeCategoryOpen, setIsChangeCategoryOpen] = useState(false);
  const [itemCategory, setItemCategory] = useState({});
  const { userSettings } = useContext(DataContext);
  const lang = userSettings.language || 'es';
  
  useEffect(() => {
    if (isOpen && inputValueNameRef.current) {
      setTimeout(() => {
        inputValueNameRef.current.focus();
      }, 0);
    }
  }, [isOpen]);

  useEffect(() => {
    setInputValueName(item?.name);
    if (item && listId) {
      setItemCategory({ id: item.categoryId, name: '', colorId: '0' });
    }
  }, [item, listId]);

  const handleDelete = (e) => {
    e.preventDefault();    
    setIsDeleteConfirmationOpen(true);
  }

  const handleConfirmDelete = (e) => {
    e.preventDefault();   
    deleteItem()
    setIsDeleteConfirmationOpen(false);
    onClose(); 
  }

  const handleCancelDelete = (e) => {
    e.preventDefault();
    setIsDeleteConfirmationOpen(false);
  }

  const handleClickChangeCategory = (e) => {
    
    e.preventDefault();
    setIsChangeCategoryOpen(true);
  }
  const handleCancelChangeCategory = () => {
    
    setIsChangeCategoryOpen(false);
  }
  
  const handleSave = () => {   
    if (inputValueName && inputValueName.trim() !== "") {      
      updateData();
    } 
      onClose(); 
    }
    
  const handlerEditName = (e) => {
    e.preventDefault();
    if (inputValueNameRef.current){
      inputValueNameRef.current.focus();
      inputValueNameRef.current.select();
    }
  }

  const handleKeyUp = (e) => {
    if (e.key === 'Enter'){           
      updateData();
      onClose(); 
    }
    
  }

  const handleInputChange = (e) => {
    setInputValueName(e.target.value);
  }

  const deleteItem = async () => {
    const result = await deleteItemFromList(listId, item.id);
    onClose();
    if (result?.undo && addUndoToast) {
      addUndoToast(translations.toastItemDeleted, result.undo);
    } else if (addToast) {
      addToast(translations.toastItemDeleted);
    }
  }

  const updateData = () => {    
    const editedItem = {
      ...item,
      name: inputValueName,      
      categoryId: itemCategory.id
    }
    editItemFromList(listId, item.id, editedItem);
   
  }  

  return (
    <>
    <Modal isOpen={isOpen} onClose={onClose} labelledBy={titleId}>
      <p id={titleId} className="modal-content-paragraph">{translations.ViewItemTitle}</p>
          <div className="inputs-container">
            <div className="input-button">
              <EditButton onClick={handlerEditName} ariaLabel={translations.ViewItemTitle} />
              <input
                type="text"
                className="input"
                aria-label={translations.ViewItemTitle}
                value={inputValueName || ''}
                onChange={handleInputChange}                
                onKeyUp={handleKeyUp}
                ref={inputValueNameRef}
              />
            </div>
          </div>
          <div className="inputs-container">                        
            <span id={categoryLabelId} className="sr-only">{translations.changeCategoryTag.replace('{name}', itemCategory.name || translations.noCategory)}</span>
            <CategoryTag 
              text={translations.changeCategoryTag.replace('{name}', lang === 'en' ? (itemCategory.nameEn || itemCategory.name || translations.noCategory) : (itemCategory.name || translations.noCategory))}
              color={categoriesColors[itemCategory.colorId] || '#fff'}
              onClick={handleClickChangeCategory}
            />

          </div>

          <div className="buttons-container">
            <ModalButton onClickHandler={handleDelete}
                text={translations.rowButtonDelete} >
                <FiTrash2 />
            </ModalButton>
            <ModalButton onClickHandler={handleSave}
                text={translations.rowButtonSave} >
                <FiSave />
            </ModalButton>
          </div>            
    </Modal>

    <ModalConfirm 
      title={translations.deleteItemConfirmMsg}
      itemName={item?.name}
      onClickNot={handleCancelDelete}
      onClickYes={handleConfirmDelete}
      notText={translations.deleteItemNotText}
      yesText={translations.deleteItemYesText}
      isOpen={isDeleteConfirmationOpen} onClose={handleCancelDelete} danger
    />
    <ModalChangeCategory
      isOpen={isChangeCategoryOpen}      
      listId={listId}
      item={item}
      itemCategory={itemCategory}
      setItemCategory={setItemCategory}
      onClose={handleCancelChangeCategory}
    />
    </>
  );
};

ModalViewItem.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  item: PropTypes.shape({
    id: PropTypes.string,
    name: PropTypes.string,
    categoryId: PropTypes.string,
  }),
  listId: PropTypes.string,
  addToast: PropTypes.func,
};

export default ModalViewItem;
