import { useContext, useState, useEffect, useId } from 'react';
import PropTypes from 'prop-types';
import { DataContext } from '../../context/DataContext';
import Modal from '../MyModals/Modal';
import styles from './ModalSelectTemplate.module.css';
import { FiFileText, FiShoppingCart, FiEdit2, FiCopy, FiTrash2 } from 'react-icons/fi';
import { getTemplateIcon } from '../../utils/templateIcons';
import EditTemplateModal from './EditTemplateModal';

const ModalSelectTemplate = ({ isOpen, onClose, onSelectTemplate, onStartFromScratch }) => {
  const {
    translations,
    userSettings,
    userTemplates,
    deleteUserTemplate,
    duplicateUserTemplate,
    addToast,
    addUndoToast,
  } = useContext(DataContext);
  const [showTemplates, setShowTemplates] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const lang = userSettings.language || 'es';
  const titleId = useId();
  const templatesTitleId = useId();

  useEffect(() => {
    if (!isOpen) {
      setShowTemplates(false);
      setEditingTemplate(null);
    }
  }, [isOpen]);

  const plantillas = [
    { id: 0, name: 'Genérica (en blanco)', nameEn: 'Generic (blank)', icon: 'list' },
    { id: 1, name: 'Lista de compras (supermercado)', nameEn: 'Shopping list (supermarket)', icon: 'shopping-cart', filename: 'supermercado-categorias.json' },
    { id: 2, name: 'Lista de viaje / valija', nameEn: 'Travel list / suitcase', icon: 'suitcase', filename: 'viaje-categorias.json' },
    { id: 3, name: 'Tareas diarias', nameEn: 'Daily tasks', icon: 'checklist', filename: 'tareas-diarias-categorias.json' },
    { id: 4, name: 'Proyecto (software o general)', nameEn: 'Project (software or general)', icon: 'code', filename: 'proyecto-categorias.json' },
    { id: 5, name: 'Limpieza del hogar', nameEn: 'Home cleaning', icon: 'home', filename: 'limpieza-hogar-categorias.json' },
    { id: 6, name: 'Estudio / universidad', nameEn: 'Study / university', icon: 'book', filename: 'estudio-categorias.json' },
    { id: 7, name: 'Organización de evento', nameEn: 'Event planning', icon: 'party', filename: 'evento-categorias.json' },
    { id: 8, name: 'Mudanza', nameEn: 'Moving', icon: 'truck', filename: 'mudanza-categorias.json' },
    { id: 9, name: 'Oficina / librería', nameEn: 'Office / stationery', icon: 'office', filename: 'oficina-categorias.json' },
    { id: 10, name: 'Hábitos y salud', nameEn: 'Habits and health', icon: 'health', filename: 'habitos-salud-categorias.json' },
  ];

  const handleStartFromScratch = () => {
    onStartFromScratch();
    onClose();
  };

  const handleSelectTemplate = (tpl) => {
    onSelectTemplate(tpl);
    onClose();
  };

  const handleBack = () => {
    setShowTemplates(false);
  };

  const handleDuplicateTemplate = async (tpl) => {
    try {
      const copy = await duplicateUserTemplate(tpl.id);
      if (copy) addToast(translations.toastTemplateDuplicated);
    } catch (error) {
      console.error('No se pudo duplicar la plantilla:', error);
    }
  };

  const handleDeleteTemplate = async (tpl) => {
    try {
      const result = await deleteUserTemplate(tpl.id);
      if (result?.undo) {
        addUndoToast(translations.toastTemplateDeleted, result.undo);
      } else {
        addToast(translations.toastTemplateDeleted);
      }
      if (editingTemplate && editingTemplate.id === tpl.id) setEditingTemplate(null);
    } catch (error) {
      console.error('No se pudo eliminar la plantilla:', error);
    }
  };

  const t = (key) => translations[key] || key;

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} labelledBy={titleId}>
        {!showTemplates ? (
          <>
            <p id={titleId} className="modal-content-paragraph">{t('selectTemplateTitle')}</p>
            <p className={styles.description}>{t('selectTemplateDescription')}</p>
            <div className={styles.choices}>
              <button
                type="button"
                className={`${styles.choiceButton} ${styles.primary}`}
                onClick={handleStartFromScratch}
              >
                <FiFileText className={styles.choiceIcon} aria-hidden="true" />
                <span className={styles.choiceLabel}>{t('startFromScratch')}</span>
              </button>
              <button
                type="button"
                className={`${styles.choiceButton} ${styles.secondary}`}
                onClick={() => setShowTemplates(true)}
              >
                <FiShoppingCart className={styles.choiceIcon} aria-hidden="true" />
                <span className={styles.choiceLabel}>{t('useTemplate')}</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <button type="button" className={styles.backButton} onClick={handleBack}>
              ← {translations.backButton}
            </button>
            <p id={titleId} className="modal-content-paragraph">{t('useTemplate')}</p>
            <div className={styles.templateGrid}>
              {plantillas.map(tpl => {
                const Icon = getTemplateIcon(tpl.icon);
                const displayName = lang === 'en' ? tpl.nameEn : tpl.name;
                return (
                  <button
                    type="button"
                    key={tpl.id}
                    className={styles.templateCard}
                    onClick={() => handleSelectTemplate(tpl)}
                  >
                    <Icon className={styles.templateIcon} aria-hidden="true" />
                    <span className={styles.templateName}>{displayName}</span>
                  </button>
                );
              })}
            </div>
            {userTemplates.length > 0 && (
              <>
                <p id={templatesTitleId} className={styles.sectionTitle}>{t('myTemplates')}</p>
                <div className={styles.templateGrid} aria-labelledby={templatesTitleId}>
                  {userTemplates.map(tpl => {
                    const Icon = getTemplateIcon(tpl.icon);
                    const displayName = lang === 'en' ? (tpl.nameEn || tpl.name) : tpl.name;
                    return (
                      <div key={tpl.id} className={styles.userTemplateCard}>
                        <button
                          type="button"
                          className={styles.templateCard}
                          onClick={() => handleSelectTemplate(tpl)}
                        >
                          <Icon className={styles.templateIcon} aria-hidden="true" />
                          <span className={styles.templateName}>{displayName}</span>
                        </button>
                        <div
                          className={styles.templateActions}
                          role="group"
                          aria-label={`${translations.templateActionsLabel}: ${displayName}`}
                        >
                          <button
                            type="button"
                            className={styles.templateAction}
                            onClick={() => setEditingTemplate(tpl)}
                            aria-label={`${translations.editTemplate}: ${displayName}`}
                            title={translations.editTemplate}
                          >
                            <FiEdit2 aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className={styles.templateAction}
                            onClick={() => handleDuplicateTemplate(tpl)}
                            aria-label={`${translations.duplicateTemplate}: ${displayName}`}
                            title={translations.duplicateTemplate}
                          >
                            <FiCopy aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className={`${styles.templateAction} ${styles.templateActionDanger}`}
                            onClick={() => handleDeleteTemplate(tpl)}
                            aria-label={`${translations.deleteTemplate}: ${displayName}`}
                            title={translations.deleteTemplate}
                          >
                            <FiTrash2 aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}
      </Modal>

      <EditTemplateModal
        isOpen={!!editingTemplate}
        onClose={() => setEditingTemplate(null)}
        template={editingTemplate}
      />
    </>
  );
};

ModalSelectTemplate.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSelectTemplate: PropTypes.func.isRequired,
  onStartFromScratch: PropTypes.func.isRequired,
};

export default ModalSelectTemplate;
