import RowSelect from "../RowSelect/RowSelect";
import { useContext, useState, useId } from "react";
import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import { DataContext } from "../../context/DataContext";
import ModalButton from '../ModalButton/ModalButton';
import { FiSave, FiArrowLeft, FiHelpCircle, FiDownload, FiUpload } from "react-icons/fi";
import Modal from './Modal';
import './Modal.css';
import styles from './ModalSettings.module.css';

const formatBackupDate = (isoDate) => {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return '';
    const pad = (value) => String(value).padStart(2, '0');
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const ModalSettings = ({ onClose, onImported = null, title = '', subtitle = '', onClickYes, isOpen, data = null }) => {
    const { translations, userSettings, exportBackup, importBackup, addToast, lastBackupAt } = useContext(DataContext);
    const navigate = useNavigate();
    const lang = userSettings.language || 'es';
    const helpUrl = lang === 'es' ? '/ayuda' : '/help';
    const titleId = useId();
    const lastBackupDate = lastBackupAt ? new Date(lastBackupAt) : null;
    const hasValidBackup = !!lastBackupDate && !Number.isNaN(lastBackupDate.getTime());
    const backupAgeDays = hasValidBackup ? (Date.now() - lastBackupDate.getTime()) / (24 * 60 * 60 * 1000) : null;
    const showOldBackupWarning = hasValidBackup && backupAgeDays > 30;

    const [pendingImport, setPendingImport] = useState(null);
    const [importFileName, setImportFileName] = useState('');
    const [importError, setImportError] = useState('');
    const [isBusy, setIsBusy] = useState(false);

    const resetImportState = () => {
        setPendingImport(null);
        setImportFileName('');
        setImportError('');
    };

    const handleClose = () => {
        resetImportState();
        onClose?.();
    };

    const handleExport = async () => {
        try {
            setIsBusy(true);
            const backup = await exportBackup();
            const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            const stamp = new Date().toISOString().slice(0, 10);
            link.href = url;
            link.download = `cuadernito-backup-${stamp}.json`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            addToast(translations.toastBackupExported);
        } catch (error) {
            console.error('No se pudo exportar el backup:', error);
            addToast(translations.toastBackupExportError);
        } finally {
            setIsBusy(false);
        }
    };

    const handleFileSelected = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        setImportError('');
        try {
            const text = await file.text();
            const payload = JSON.parse(text);
            if (!payload || payload.app !== 'cuadernito' || !payload.data) {
                throw new Error(translations.importBackupInvalid);
            }
            setPendingImport(payload);
            setImportFileName(file.name);
        } catch (error) {
            setPendingImport(null);
            setImportFileName('');
            setImportError(error?.message || translations.importBackupInvalid);
        }
    };

    const handleConfirmImport = async () => {
        if (!pendingImport) return;
        try {
            setIsBusy(true);
            await importBackup(pendingImport);
            resetImportState();
            addToast(translations.toastBackupImported);
            if (onImported) {
                onImported();
            } else {
                handleClose();
            }
        } catch (error) {
            console.error('No se pudo importar el backup:', error);
            setImportError(translations.importBackupInvalid);
        } finally {
            setIsBusy(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={handleClose} labelledBy={titleId}>
            <h1 id={titleId} className="modal-content-title">{title}</h1>
            <p className="modal-content-paragraph">{subtitle}</p>
            <RowSelect
                text={translations.modalSettingsThemeText}
                nameSelect='theme'
                options={data.themes}
                selectedValue={data.userSettings.themeId}
                handlerSelect={data.setThemeHandler}
            />
            <RowSelect
                text={translations.modalSettingsLanguageText}
                nameSelect='language'
                options={data.languages}
                selectedValue={data.userSettings.language}
                handlerSelect={data.setLanguageHandler}
            />

            <div className={styles.backupSection}>
                <p className={styles.backupTitle}>{translations.backupSectionTitle}</p>
                <p className={styles.backupDescription}>{translations.backupSectionDescription}</p>
                <div className={styles.backupStatus} role="status" aria-live="polite">
                    <p className={styles.backupLastBackup}>
                        {hasValidBackup
                            ? translations.lastBackupLabel.replace('{date}', formatBackupDate(lastBackupAt))
                            : translations.lastBackupNever}
                    </p>
                    {!hasValidBackup && (
                        <p className={styles.backupWarning}>{translations.backupNeverWarning}</p>
                    )}
                    {showOldBackupWarning && (
                        <p className={styles.backupWarning}>{translations.backupOldWarning}</p>
                    )}
                </div>
                <div className={styles.backupButtons}>
                    <button type="button" className={styles.backupButton} onClick={handleExport} disabled={isBusy}>
                        <FiDownload />
                        <span>{translations.exportData}</span>
                    </button>
                    <label className={`${styles.backupButton} ${isBusy ? styles.disabled : ''}`}>
                        <FiUpload />
                        <span>{translations.importData}</span>
                        <input
                            type="file"
                            accept="application/json,.json"
                            className={styles.fileInput}
                            onChange={handleFileSelected}
                            disabled={isBusy}
                            aria-label={translations.importData}
                        />
                    </label>
                </div>

                {pendingImport && (
                    <div className={styles.importConfirm}>
                        <p className={styles.importConfirmText}>
                            {translations.importBackupConfirm}
                            {importFileName ? <><br /><strong>{importFileName}</strong></> : null}
                        </p>
                        <div className={styles.importConfirmButtons}>
                            <button type="button" className={styles.confirmImportButton} onClick={handleConfirmImport} disabled={isBusy}>
                                {translations.importBackupYes}
                            </button>
                            <button type="button" className={styles.cancelImportButton} onClick={resetImportState} disabled={isBusy}>
                                {translations.importBackupNo}
                            </button>
                        </div>
                    </div>
                )}

                {importError && <p className={styles.importError}>{importError}</p>}
            </div>

            <div className="buttons-container">
                <ModalButton onClickHandler={() => { handleClose(); navigate(helpUrl); }}
                    text={translations.helpButton} >
                    <FiHelpCircle />
                </ModalButton>
                <ModalButton onClickHandler={handleClose}
                    text={translations.backButton} >
                    <FiArrowLeft />
                </ModalButton>
                <ModalButton onClickHandler={onClickYes}
                    text={translations.rowButtonSave} >
                    <FiSave />
                </ModalButton>
            </div>
        </Modal>
    )
}

ModalSettings.propTypes = {
    onClose: PropTypes.func,
    onImported: PropTypes.func,
    title: PropTypes.string,
    subtitle: PropTypes.string,
    onClickYes: PropTypes.func,
    isOpen: PropTypes.bool.isRequired,
    data: PropTypes.shape({
        themes: PropTypes.array,
        languages: PropTypes.array,
        userSettings: PropTypes.shape({
            themeId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
            language: PropTypes.string,
        }),
        setThemeHandler: PropTypes.func,
        setLanguageHandler: PropTypes.func,
    }),
};
