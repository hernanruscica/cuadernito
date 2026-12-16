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
  const locale = language === 'en' ? 'en-US' : 'es-ES';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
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
    const position = (isString ? options.position : input?.position) ?? 'bottom';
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

  const [dataRevision, setDataRevision] = useState(0);
  const refreshData = useCallback(() => {
    setDataRevision((revision) => revision + 1);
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
  }, [dataRevision]);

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
        } finally {
          refreshData();
        }
        addToast({ message: restored ? translations.toastUndone : translations.toastUndoError });
      },
    });
  }, [addToast, translations, refreshData]);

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

  const withDataRefresh = useCallback((action) => async (...args) => {
    try {
      return await action(...args);
    } finally {
      // Fuerza una nueva lectura de IndexedDB además del evento de liveQuery.
      // Así la UI se actualiza siempre, incluso si el navegador no emite el cambio.
      refreshData();
    }
  }, [refreshData]);

  const actions = useMemo(() => ({
    // Lists
    addList: withDataRefresh(createList),
    editList: withDataRefresh(editList),
    deleteListFromContext: withDataRefresh(deleteList),
    // Items
    addItemToList: withDataRefresh(addItemToList),
    editItemFromList: withDataRefresh(editItemFromList),
    deleteItemFromList: withDataRefresh(deleteItemFromList),
    deleteItemsFromList: withDataRefresh(deleteItemsFromList),
    deleteCheckedItems: withDataRefresh(deleteCheckedItems),
    setAllItemsChecked: withDataRefresh(setAllItemsChecked),
    moveItem: withDataRefresh(moveItem),
    moveItems: withDataRefresh(moveItems),
    moveItemsFromCategory: withDataRefresh(moveItemsFromCategory),
    // Categories
    addListCategory: withDataRefresh(addListCategory),
    editListCategory: withDataRefresh(editListCategory),
    deleteListCategory: withDataRefresh(deleteListCategory),
    moveCategory: withDataRefresh(moveCategory),
    // Templates
    addUserTemplate: withDataRefresh(addUserTemplate),
    updateUserTemplate: withDataRefresh(updateUserTemplate),
    deleteUserTemplate: withDataRefresh(deleteUserTemplate),
    duplicateUserTemplate: withDataRefresh(duplicateUserTemplate),
    // Undo
    restoreUndo: withDataRefresh(restoreUndo),
    // Settings & backup
    editUserSetting: withDataRefresh(saveUserSettings),
    exportBackup: withDataRefresh(exportBackup),
    importBackup: withDataRefresh(importDatabase),
  }), [withDataRefresh, exportBackup]);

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
    ...actions,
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
