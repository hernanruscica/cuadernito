import { useState, useContext, useEffect, useId } from 'react';
import PropTypes from 'prop-types';
import { DataContext } from '../../context/DataContext';
import Modal from '../MyModals/Modal';
import ModalButton from '../ModalButton/ModalButton';
import { FiSave, FiXCircle } from 'react-icons/fi';
import styles from './SaveTemplateModal.module.css';
import { snapshotCategories } from '../../db/database';
import { TEMPLATE_ICON_OPTIONS } from '../../utils/templateIcons';

const SaveTemplateModal = ({ isOpen, onClose, listCategories = [], currentTemplateId = null, onSaveAsNew }) => {
  const { translations, userSettings, userTemplates, addUserTemplate, updateUserTemplate, addToast } = useContext(DataContext);
  const lang = userSettings.language || 'es';
  const formId = useId();
  const titleId = `${formId}-title`;
  const nameId = `${formId}-name`;
  const descriptionId = `${formId}-description`;
  const iconGroupLabelId = `${formId}-icon-label`;

  const existingTemplate = userTemplates.find(t => t.id === currentTemplateId);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('list');

  useEffect(() => {
    if (isOpen && existingTemplate) {
      setName(lang === 'en' ? (existingTemplate.nameEn || existingTemplate.name) : existingTemplate.name);
      setDescription(lang === 'en' ? (existingTemplate.descriptionEn || existingTemplate.description || '') : (existingTemplate.description || ''));
      setSelectedIcon(existingTemplate.icon || 'list');
    } else if (isOpen) {
      setName('');
      setDescription('');
      setSelectedIcon('list');
    }
  }, [isOpen, existingTemplate, lang]);

  const buildTemplate = () => ({
    name: name.trim(),
    nameEn: lang === 'en' ? name.trim() : '',
    description: lang === 'es' ? description.trim() : '',
    descriptionEn: lang === 'en' ? description.trim() : '',
    icon: selectedIcon,
    categories: snapshotCategories(listCategories),
  });

  const handleSaveAsNew = async () => {
    if (name.trim() === '') return;
    try {
      const tpl = await addUserTemplate(buildTemplate());
      addToast(translations.toastTemplateSaved);
      onSaveAsNew?.(tpl.id);
      reset();
    } catch (error) {
      console.error('No se pudo guardar la plantilla:', error);
    }
  };

  const handleUpdate = async () => {
    if (name.trim() === '' || !existingTemplate) return;
    try {
      await updateUserTemplate(existingTemplate.id, buildTemplate());
      addToast(translations.toastTemplateUpdated);
      reset();
    } catch (error) {
      console.error('No se pudo actualizar la plantilla:', error);
    }
  };

  const reset = () => {
    setName('');
    setDescription('');
    setSelectedIcon('list');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} labelledBy={titleId}>
      <p id={titleId} className="modal-content-paragraph">{translations.saveTemplateTitle}</p>

      <p className={styles.info}>
        {listCategories.length} {translations.saveTemplateCategoriesCount}
      </p>

      <label className={styles.label} htmlFor={nameId}>{translations.saveTemplateNameLabel}</label>
      <input
        id={nameId}
        className={styles.input}
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={translations.saveTemplateNameLabel}
      />

      <label className={styles.label} htmlFor={descriptionId}>{translations.saveTemplateDescriptionLabel}</label>
      <textarea
        id={descriptionId}
        className={styles.textarea}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={translations.saveTemplateDescriptionLabel}
        rows={3}
      />

      <span id={iconGroupLabelId} className={styles.label}>{translations.iconLabel}</span>
      <div className={styles.iconGrid} role="group" aria-labelledby={iconGroupLabelId}>
        {TEMPLATE_ICON_OPTIONS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className={`${styles.iconBtn} ${selectedIcon === key ? styles.iconBtnSelected : ''}`}
            onClick={() => setSelectedIcon(key)}
            aria-label={`${translations.iconLabel}: ${key}`}
            title={`${translations.iconLabel}: ${key}`}
            aria-pressed={selectedIcon === key}
          >
            <Icon className={styles.iconSvg} aria-hidden="true" />
          </button>
        ))}
      </div>

      <div className="buttons-container">
        <ModalButton onClickHandler={onClose} text={translations.cancelButton}>
          <FiXCircle />
        </ModalButton>
        {existingTemplate ? (
          <>
            <ModalButton onClickHandler={handleUpdate} text={translations.updateTemplate}>
              <FiSave />
            </ModalButton>
            <ModalButton onClickHandler={handleSaveAsNew} text={translations.saveAsNewTemplate}>
              <FiSave />
            </ModalButton>
          </>
        ) : (
          <ModalButton onClickHandler={handleSaveAsNew} text={translations.saveTemplateButton}>
            <FiSave />
          </ModalButton>
        )}
      </div>
    </Modal>
  );
};

SaveTemplateModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  listCategories: PropTypes.arrayOf(PropTypes.object),
  currentTemplateId: PropTypes.string,
  onSaveAsNew: PropTypes.func,
};

export default SaveTemplateModal;
