import { useContext, useEffect, useId, useState } from 'react';
import PropTypes from 'prop-types';
import Modal from '../MyModals/Modal';
import ModalButton from '../ModalButton/ModalButton';
import { FiSave, FiXCircle } from 'react-icons/fi';
import { DataContext } from '../../context/DataContext';
import { TEMPLATE_ICON_OPTIONS } from '../../utils/templateIcons';
import styles from '../SaveTemplateModal/SaveTemplateModal.module.css';

const EditTemplateModal = ({ isOpen, onClose, template }) => {
  const { translations, userSettings, updateUserTemplate, addToast } = useContext(DataContext);
  const lang = userSettings.language || 'es';
  const formId = useId();
  const titleId = `${formId}-title`;
  const nameId = `${formId}-name`;
  const descriptionId = `${formId}-description`;
  const iconGroupLabelId = `${formId}-icon-label`;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('list');

  useEffect(() => {
    if (!isOpen || !template) return;
    setName(lang === 'en' ? (template.nameEn || template.name || '') : (template.name || ''));
    setDescription(lang === 'en'
      ? (template.descriptionEn || template.description || '')
      : (template.description || ''));
    setSelectedIcon(template.icon || 'list');
  }, [isOpen, template, lang]);

  const handleSave = async () => {
    if (!template || name.trim() === '') return;
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    await updateUserTemplate(template.id, {
      name: trimmedName,
      nameEn: lang === 'en' ? trimmedName : '',
      description: lang === 'es' ? trimmedDescription : '',
      descriptionEn: lang === 'en' ? trimmedDescription : '',
      icon: selectedIcon,
    });
    addToast(translations.toastTemplateUpdated);
    onClose?.();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} labelledBy={titleId}>
      <p id={titleId} className="modal-content-paragraph">{translations.editTemplateTitle}</p>

      <label className={styles.label} htmlFor={nameId}>{translations.saveTemplateNameLabel}</label>
      <input
        id={nameId}
        className={styles.input}
        type="text"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder={translations.saveTemplateNameLabel}
      />

      <label className={styles.label} htmlFor={descriptionId}>{translations.saveTemplateDescriptionLabel}</label>
      <textarea
        id={descriptionId}
        className={styles.textarea}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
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
        <ModalButton onClickHandler={handleSave} text={translations.rowButtonSave}>
          <FiSave />
        </ModalButton>
      </div>
    </Modal>
  );
};

EditTemplateModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  template: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
    nameEn: PropTypes.string,
    description: PropTypes.string,
    descriptionEn: PropTypes.string,
    icon: PropTypes.string,
  }),
};

EditTemplateModal.defaultProps = {
  template: null,
};

export default EditTemplateModal;
