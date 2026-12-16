import styles from './HeaderApp.module.css';
import SettingsButton from "../Buttons/SettingsButton";
import NotebookButton from '../Buttons/NotebookButton';
import PreviousButton from '../Buttons/PreviousButton';
import HeaderAppButton from "./HeaderAppButton";
import { useContext, useState, useEffect, useRef } from 'react';
import { DataContext } from '../../context/DataContext';
import { ModalSettings } from '../MyModals/ModalSettings';
import { useNavigate, useLocation } from 'react-router-dom';

const HeaderApp = () => {
    const { translations, isDataLoaded, userSettings, editUserSetting, themes, addToast, toasts } = useContext(DataContext);  
    const [ showSettingsModal, setShowSettingsModal] = useState(false);
    const [ currentUserSettings, setCurrentUserSettings] = useState({});
    const [ backupUserSettings, setBackupUserSettings] = useState({});
    const logoRef = useRef(null);
    const seenToastIdsRef = useRef(new Set());
    const navigate =  useNavigate();
    const location = useLocation();

    useEffect(() => {
        const newToasts = toasts.filter((toast) => !seenToastIdsRef.current.has(toast.id));
        toasts.forEach((toast) => seenToastIdsRef.current.add(toast.id));
        if (!newToasts.length) return;

        const logo = logoRef.current;
        if (!logo) return;

        // Reinicia la animación aunque ya haya un toast anterior visible.
        logo.classList.remove(styles.headerImageWiggle);
        void logo.offsetWidth;
        logo.classList.add(styles.headerImageWiggle);
    }, [toasts]);

    const handlerSettings = (e) => {
        e.preventDefault();        
        setBackupUserSettings(userSettings);
        setShowSettingsModal(!showSettingsModal);
    }

    const GoBack = (e) => {
        e.preventDefault();
        const path = location.pathname;

        if (path === '/') {
            return;
        }

        if (path === '/help' || path === '/ayuda') {
            navigate('/');
            return;
        }

        const listMatch = path.match(/^\/lists\/[^/]+$/);
        if (listMatch) {
            navigate('/lists');
            return;
        }

        navigate('/');
    }

    const goHome = (e) => {
        e.preventDefault();
        navigate('/');
    }

    const handlerSelectThemeChange = (e) => {           
        editUserSetting({
            ...currentUserSettings,
            themeId: e.target.value
        });      
    }
    const handlerSelectLanguageChange = (e) => {             
        editUserSetting({
            ...currentUserSettings,
            language: e.target.value
        });
    }

    const handlerSaveSettings = (e) => {        
        e.preventDefault();
        setShowSettingsModal(!showSettingsModal);
        addToast(translations.toastSettingsSaved);
    }

    const handlerSettingsImported = () => {
        setShowSettingsModal(false);
    }

    const handlerCancelSettings = (e) => {    
        if (e) e.preventDefault();
        editUserSetting(backupUserSettings);
        setShowSettingsModal(false);        
    }    
    
    useEffect(() => {
        if (isDataLoaded){
            setCurrentUserSettings(userSettings);
        }
    }, [isDataLoaded, userSettings]);    

    const data = {
        themes: themes,
        languages: [{id: "en", name: "English"}, {id: "es", name: "Español"}],
        userSettings: currentUserSettings,
        setThemeHandler: handlerSelectThemeChange,
        setLanguageHandler: handlerSelectLanguageChange
    }
    
    return(
        <header className={styles.container}>            
            <ModalSettings 
            isOpen={showSettingsModal}
            onClose={handlerCancelSettings}
            title={translations.modalSettingsTitle}
            subtitle={translations.modalSettingsSubtitle} 
            onClickYes={handlerSaveSettings}
            onImported={handlerSettingsImported}
            data={data}
            />             
    
            <img
                ref={logoRef}
                src="/images/Cuadernito-logo-barra.png"
                alt="Cuadernito app"
                title="Cuadernito app"
                className={styles.headerImage}
                onClick={goHome}
                onAnimationEnd={(e) => e.currentTarget.classList.remove(styles.headerImageWiggle)}
            />

            <HeaderAppButton onClickHandler={GoBack} 
                text={translations.backButton} >
                <PreviousButton />
            </HeaderAppButton>

            <HeaderAppButton url="/" 
                text={translations.headerSettingsButton} 
                onClickHandler = {handlerSettings}>
                <SettingsButton />
            </HeaderAppButton>

            <HeaderAppButton url="/lists" 
                text={translations.headerListButton} >
                <NotebookButton />
            </HeaderAppButton>
            
            
        </header>
    )
}
export default HeaderApp;