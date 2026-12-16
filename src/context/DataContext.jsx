import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useLiveQuery } from 'dexie-react-hooks';
import categoriesColors from '../categoriesColors.json';
import defaultThemes from '../themes.json';
import translationsSrc from '../translations.json';
import {
  BACKUP_META_KEY,
  addItemToList,
  addListCategory,
  addUserTemplate,
  createList,
  db,
  deleteCheckedItems,
  deleteItemFromList,
  deleteItemsFromList,
  deleteList,
  deleteListCategory,
  deleteUserTemplate,
  duplicateUserTemplate,
  editItemFromList,
  editList,
  editListCategory,
  exportDatabase,
  importDatabase,
  initDatabase,
  markBackupExported,
  moveCategory,
  moveItem,
  moveItems,
  moveItemsFromCategory,
  restoreUndo,
  saveUserSettings,
  setAllItemsChecked,
  updateUserTemplate,
} from '../db/database';

const DataContext = createContext(null);

const formatDate = (isoDate, language = 'es') => {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const locale = language === 'en' ? 'en-GB' : 'es-ES';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
};

const EMPTY_SETTINGS = { language: 'es', themeId: 0 };

const DataProviderInner = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const toastIdRef = useRef(0);

  const addToast = useCallback((input, options = {}) => {
    const toastId = `toast-${Date.now()}-${toastIdRef.current += 1}`;
    const isString = typeof input === 'string';
    const actionLabel = isString ? (options.actionLabel ?? null) : (input?.actionLabel ?? null);
    const onAction = isString ? (options.onAction ?? null) : (input?.onAction ?? null);
    const position = (isString ? options.position : input?.position)
      ?? (actionLabel && typeof onAction === 'function' ? 'bottom' : 'top');
    const toast = isString
      ? {
          id: toastId,
          message: input,
          duration: options.duration ?? 2000,
          actionLabel,
          onAction,
          dismissible: options.dismissible ?? false,
          position,
        }
      : {
          id: input?.id || toastId,
          message: input?.message ?? '',
          duration: input?.duration ?? (actionLabel ? 6000 : 2000),
          actionLabel,
          onAction,
          dismissible: input?.dismissible ?? false,
          position,
        };
    setToasts((previous) => [...previous, toast]);
    return toast.id;
  }, []);

  const removeToast = useCallback((toastId) => {
    setToasts((previous) => previous.filter((toast) => (typeof toast === 'object' ? toast.id !== toastId : toast !== toastId)));
  }, []);

  const exportBackup = useCallback(async () => {
    const backup = await exportDatabase();
    await markBackupExported(backup.exportedAt);
    return backup;
  }, []);

  const snapshot = useLiveQuery(async () => {
    const [lists, categories, items, templates, settingsRow, backupInfo] = await Promise.all([
      db.lists.orderBy('position').toArray(),
      db.categories.toArray(),
      db.items.toArray(),
      db.templates.toArray(),
      db.settings.get('userSettings'),
      db.meta.get(BACKUP_META_KEY),
    ]);
    return {
      lists,
      categories,
      items,
      templates,
      settings: settingsRow || null,
      backupInfo: backupInfo || null,
    };
  }, []);

  const isDataLoaded = snapshot !== undefined;
  const userSettings = useMemo(() => {
    const raw = snapshot?.settings || EMPTY_SETTINGS;
    return {
      language: raw.language === 'en' ? 'en' : 'es',
      themeId: raw.themeId ?? EMPTY_SETTINGS.themeId,
    };
  }, [snapshot]);

  const translations = useMemo(
    () => translationsSrc[userSettings.language] || translationsSrc.es || translationsSrc,
    [userSettings.language],
  );
  const addUndoToast = useCallback((message, undo) => {
    if (!undo) return null;
    return addToast({
      message,
      actionLabel: translations.undoAction,
      duration: 6000,
      position: 'bottom',
      onAction: async () => {
        let restored = false;
        try {
          restored = await restoreUndo(undo);
        } catch (error) {
          console.error('No se pudo deshacer la acción:', error);
        }
        addToast({ message: restored ? translations.toastUndone : translations.toastUndoError });
      },
    });
  }, [addToast, translations]);

  const lists = useMemo(() => {
    if (!snapshot) return [];
    const categoriesByList = new Map();
    for (const category of snapshot.categories) {
      if (!categoriesByList.has(category.listId)) categoriesByList.set(category.listId, []);
      categoriesByList.get(category.listId).push(category);
    }
    const itemsByList = new Map();
    for (const item of snapshot.items) {
      if (!itemsByList.has(item.listId)) itemsByList.set(item.listId, []);
      itemsByList.get(item.listId).push(item);
    }

    return snapshot.lists.map((list) => {
      const categories = [...(categoriesByList.get(list.id) || [])]
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      const items = [...(itemsByList.get(list.id) || [])]
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      return {
        ...list,
        createdDate: formatDate(list.createdAt, userSettings.language),
        categories,
        items,
      };
    });
  }, [snapshot, userSettings.language]);

  const userTemplates = useMemo(() => {
    if (!snapshot) return [];
    return [...snapshot.templates].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }, [snapshot]);

  const value = {
    lists,
    items: [],
    categoriesColors,
    isDataLoaded,
    translations,
    toasts,
    addToast,
    addUndoToast,
    removeToast,
    userSettings,
    themes: defaultThemes,
    userTemplates,
    lastBackupAt: snapshot?.backupInfo?.lastBackupAt || null,
    // Lists
    addList: createList,
    editList,
    deleteListFromContext: deleteList,
    // Items
    addItemToList,
    editItemFromList,
    deleteItemFromList,
    deleteItemsFromList,
    deleteCheckedItems,
    setAllItemsChecked,
    moveItem,
    moveItems,
    moveItemsFromCategory,
    // Categories
    addListCategory,
    editListCategory,
    deleteListCategory,
    moveCategory,
    // Templates
    addUserTemplate,
    updateUserTemplate,
    deleteUserTemplate,
    duplicateUserTemplate,
    // Undo
    restoreUndo,
    // Settings & backup
    editUserSetting: saveUserSettings,
    exportBackup,
    importBackup: importDatabase,
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
};

const DataProvider = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    initDatabase()
      .catch((error) => {
        console.error('No se pudo inicializar la base de datos local:', error);
        if (!cancelled) setInitError(error);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => { cancelled = true; };
  }, []);

  if (!ready) {
    return (
      <div style={{ padding: '40px 16px', textAlign: 'center', fontFamily: 'sans-serif' }}>
        {translationsSrc.es.loadingApp}
      </div>
    );
  }

  if (initError) {
    return (
      <div style={{ padding: '40px 16px', textAlign: 'center', fontFamily: 'sans-serif' }}>
        {translationsSrc.es.loadingAppError}
      </div>
    );
  }

  return <DataProviderInner>{children}</DataProviderInner>;
};

DataProviderInner.propTypes = {
  children: PropTypes.node,
};

DataProvider.propTypes = {
  children: PropTypes.node,
};

export { DataContext, DataProvider };
