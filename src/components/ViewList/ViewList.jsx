import { useContext, useState, useEffect, useRef, useMemo, useCallback } from "react";
import NotebookSheet from "../NotebookSheet/NotebookSheet";
import ListItem from "./ListItem/ListItem";
import RowButtonInput from "../RowButtonInput/RowButtonInput";
import RowLabel from "../RowLabel/RowLabel";

import { useParams } from "react-router-dom";
import { DataContext } from "../../context/DataContext";

import AddItemButton from "../AddItemButton/AddItemButton";
import { FiSave, FiRefreshCw, FiMove, FiTrash2, FiX, FiChevronDown, FiChevronUp } from 'react-icons/fi';
import SaveTemplateModal from "../SaveTemplateModal/SaveTemplateModal";

import { ModalMoveItemsToCategory } from "../MyModals/ModalMoveItemsToCategory";
import CategoryTag from "../CategoryTag/CategoryTag";
import DragHandIcon from "../Icons/DragHandIcon";
import { RowNormal } from "../RowNormal/RowNormal";
import { snapshotCategories } from "../../db/database";
import { getListStats } from "../../utils/listStats";
import builtInTemplates from "../../plantillas.json";

import Sortable from "sortablejs";
import "./sortable.css";
import styles from "./ViewList.module.css";

const SORTABLE_GROUP = 'cuadernito-items';

function ViewList() {
  const {
    lists,
    editList,
    addItemToList,
    editItemFromList,
    deleteItemsFromList,
    translations,
    categoriesColors,
    moveItem,
    moveItems,
    moveItemsFromCategory,
    moveCategory,
    addToast,
    addUndoToast,
    userSettings,
    userTemplates,
    updateUserTemplate,
  } = useContext(DataContext);
  const { listId } = useParams();

  const sheetRef = useRef(null);
  const inputEditListRef = useRef(null);
  const sortableInstancesRef = useRef([]);
  const categoryDragActiveRef = useRef(false);

  const [inputValueListName, setInputValueListName] = useState('');

  const [inputValue, setInputValue] = useState("");
  const [groupCategoryId, setGroupCategoryId] = useState(null);
  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [hideChecked, setHideChecked] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState(() => new Set());
  const [collapsedCategoryIds, setCollapsedCategoryIds] = useState(() => new Set());

  const currentList = useMemo(
    () => lists.find((list) => String(list.id) === String(listId)) || null,
    [lists, listId],
  );

  const categories = useMemo(() => currentList?.categories || [], [currentList]);
  const items = useMemo(() => currentList?.items || [], [currentList]);
  const listStats = useMemo(() => getListStats(currentList), [currentList]);

  const catName = useCallback((cat) => {
    const lang = userSettings.language || 'es';
    return lang === 'en' ? (cat.nameEn || cat.name) : cat.name;
  }, [userSettings.language]);

  const categoriesSnapshot = useMemo(() => snapshotCategories(categories), [categories]);
  const hasTemplateChanges = useMemo(() => {
    if (!currentList) return false;
    const toKeys = (categoryList) => (categoryList || []).map((category) => JSON.stringify([
      category.name ?? '',
      category.nameEn ?? '',
      String(category.colorId ?? '0'),
      !!category.isSystem,
    ]));
    const currentKeys = toKeys(categoriesSnapshot);
    const originalKeys = toKeys(currentList.originalCategories || []);
    if (currentKeys.length !== originalKeys.length) return true;
    return currentKeys.some((key, index) => key !== originalKeys[index]);
  }, [categoriesSnapshot, currentList]);

  const lang = userSettings.language || 'es';
  const currentTemplateId = currentList?.templateId;
  const existingTemplate = useMemo(() => {
    if (currentTemplateId === null || currentTemplateId === undefined) return null;
    return userTemplates.find((template) => String(template.id) === String(currentTemplateId)) || null;
  }, [currentTemplateId, userTemplates]);
  const builtInTemplate = useMemo(() => {
    if (currentTemplateId === null || currentTemplateId === undefined) return null;
    return builtInTemplates.find((template) => String(template.id) === String(currentTemplateId)) || null;
  }, [currentTemplateId]);
  const templateDisplayName = useMemo(() => {
    if (existingTemplate) {
      return lang === 'en'
        ? (existingTemplate.nameEn || existingTemplate.name)
        : existingTemplate.name;
    }
    if (builtInTemplate) {
      return lang === 'en' ? builtInTemplate.nameEn : builtInTemplate.name;
    }
    return null;
  }, [existingTemplate, builtInTemplate, lang]);
  let templateHint = translations.templateMissingHint;
  if (currentTemplateId === null || currentTemplateId === undefined) {
    templateHint = translations.noTemplateHint;
  } else if (existingTemplate) {
    templateHint = hasTemplateChanges ? translations.templateChangesHint : translations.templateUpToDateHint;
  } else if (builtInTemplate) {
    templateHint = translations.templateBuiltInHint;
  }

  // Keep the editable list name in sync with the database value without clobbering typing
  const currentListId = currentList?.id;
  const currentListName = currentList?.name;
  useEffect(() => {
    if (currentListId) {
      setInputValueListName(currentListName || translations.defaultListName);
    }
  }, [currentListId, currentListName, translations.defaultListName]);

  useEffect(() => {
    setGroupCategoryId(null);
    setShowMoveModal(false);
    setHideChecked(false);
    setSelectedItemIds((previous) => (previous.size > 0 ? new Set() : previous));
    setCollapsedCategoryIds((previous) => (previous.size > 0 ? new Set() : previous));
  }, [listId]);

  const toggleCategoryCollapsed = useCallback((categoryId) => {
    setCollapsedCategoryIds((previous) => {
      const next = new Set(previous);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
  }, []);

  const itemsByCategory = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      if (!map.has(item.categoryId)) map.set(item.categoryId, []);
      map.get(item.categoryId).push(item);
    }
    for (const categoryItems of map.values()) {
      categoryItems.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    }
    return map;
  }, [items]);

  const checkedCount = useMemo(() => items.filter((item) => item.checked).length, [items]);

  const visibleItemsByCategory = useMemo(() => {
    const map = new Map();
    for (const [categoryId, categoryItems] of itemsByCategory.entries()) {
      const visible = hideChecked ? categoryItems.filter((item) => !item.checked) : categoryItems;
      if (visible.length > 0) map.set(categoryId, visible);
    }
    return map;
  }, [itemsByCategory, hideChecked]);

  const visibleItems = useMemo(() => {
    const list = [];
    for (const category of categories) {
      const categoryItems = visibleItemsByCategory.get(category.id);
      if (categoryItems) list.push(...categoryItems);
    }
    return list;
  }, [categories, visibleItemsByCategory]);

  useEffect(() => {
    if (hideChecked && checkedCount === 0) setHideChecked(false);
  }, [hideChecked, checkedCount]);

  useEffect(() => {
    setSelectedItemIds((previous) => {
      if (previous.size === 0) return previous;
      const validIds = new Set(visibleItems.map((item) => item.id));
      const next = new Set();
      let changed = false;
      previous.forEach((id) => {
        if (validIds.has(id)) next.add(id);
        else changed = true;
      });
      return changed ? next : previous;
    });
  }, [visibleItems]);

  useEffect(() => {
    const active = selectedItemIds.size > 0;
    document.body.classList.toggle('cuadernito-has-selection', active);
    return () => document.body.classList.remove('cuadernito-has-selection');
  }, [selectedItemIds.size]);

  // Categories without visible items are hidden (including the default one).
  const displayedCategories = useMemo(
    () => categories.filter((category) => (visibleItemsByCategory.get(category.id) || []).length > 0),
    [categories, visibleItemsByCategory],
  );

  const displayedKey = displayedCategories.map((category) => category.id).join('|');

  const latestRef = useRef({});
  latestRef.current = {
    listId,
    translations,
    moveItem,
    moveItems,
    moveCategory,
    addToast,
    selectedItemIds,
    displayedCategories,
    itemsByCategory,
    hideChecked,
  };

  // SortableJS instances (one per rendered category container)
  useEffect(() => {
    const root = sheetRef.current;
    if (!root) return undefined;

    const containers = root.querySelectorAll('[data-category-id]');
    const instances = [];

    const revertDomMove = (item, from, oldIndex) => {
      // Restore the DOM to its pre-drag state so React stays the single source of truth.
      if (item.parentNode) item.parentNode.removeChild(item);
      const referenceNode = from.children[oldIndex] || null;
      from.insertBefore(item, referenceNode);
    };

    const handleEnd = (evt) => {
      document.body.classList.remove('cuadernito-is-dragging');
      const { item, from, to, oldIndex, newIndex } = evt;
      if (!item || !from || !to) return;

      if (from === to && oldIndex === newIndex) return;

      revertDomMove(item, from, oldIndex);

      const itemId = item.dataset?.itemId;
      const toCategoryId = to.dataset?.categoryId;
      if (!itemId || !toCategoryId) return;

      const {
        listId: currentListId,
        moveItem: moveItemAction,
        moveItems: moveItemsAction,
        addToast: notify,
        translations: t,
        selectedItemIds: selected,
        displayedCategories: visibleCategories,
        itemsByCategory: categoryItems,
        hideChecked: hideCheckedActive,
      } = latestRef.current;

      const draggedIsSelected = !!selected && selected.has(itemId);

      if (draggedIsSelected && selected.size > 1) {
        // Move every selected item to the target category, preserving their current visual order.
        const orderedSelectedIds = [];
        visibleCategories.forEach((category) => {
          (categoryItems.get(category.id) || []).forEach((entry) => {
            if (selected.has(entry.id)) orderedSelectedIds.push(entry.id);
          });
        });

        Promise.resolve(moveItemsAction(currentListId, orderedSelectedIds, toCategoryId))
          .then((result) => {
            if (result?.moved) {
              notify(t.toastCategoryChanged);
            }
            setSelectedItemIds(new Set());
          })
          .catch((error) => {
            console.error('No se pudieron mover los items:', error);
            notify(t.toastMoveError);
          });
        return;
      }

      let actualIndex = newIndex;
      if (hideCheckedActive) {
        const targetItems = [...(categoryItems.get(toCategoryId) || [])];
        const targetWithoutDragged = from === to
          ? targetItems.filter((entry) => entry.id !== itemId)
          : targetItems;
        const targetVisible = targetWithoutDragged.filter((entry) => !entry.checked);
        if (targetVisible.length === 0) {
          actualIndex = 0;
        } else if (newIndex >= targetVisible.length) {
          const lastVisible = targetVisible[targetVisible.length - 1];
          actualIndex = targetWithoutDragged.findIndex((entry) => entry.id === lastVisible.id) + 1;
        } else {
          const nextVisible = targetVisible[newIndex];
          actualIndex = targetWithoutDragged.findIndex((entry) => entry.id === nextVisible.id);
        }
      }

      Promise.resolve(moveItemAction(currentListId, itemId, toCategoryId, actualIndex))
        .then((result) => {
          if (result?.undo) {
            const message = result.moved
              ? t.toastCategoryChanged
              : t.toastItemMoved.replace('{name}', item.textContent?.trim() || '');
            notify(message);
          }
          if (draggedIsSelected) {
            setSelectedItemIds(new Set());
          }
        })
        .catch((error) => {
          console.error('No se pudo mover el item:', error);
          notify(t.toastMoveError);
        });
    };

    const finishCategoryDrag = () => {
      setTimeout(() => {
        categoryDragActiveRef.current = false;
      }, 80);
    };

    const handleCategoryEnd = (evt) => {
      document.body.classList.remove('cuadernito-is-dragging');
      const { item, from } = evt;
      if (!item || !from) {
        finishCategoryDrag();
        return;
      }
      if (evt.oldIndex === evt.newIndex) {
        finishCategoryDrag();
        return;
      }

      revertDomMove(item, from, evt.oldIndex);

      const categoryId = item.dataset?.categoryGroupId;
      if (!categoryId) {
        finishCategoryDrag();
        return;
      }

      const {
        listId: currentListId,
        moveCategory: moveCategoryAction,
        addToast: notify,
        translations: t,
        displayedCategories: visibleCategories,
      } = latestRef.current;

      const visibleIds = visibleCategories.map((category) => category.id);
      const currentIndex = visibleIds.indexOf(categoryId);
      if (currentIndex === -1) {
        finishCategoryDrag();
        return;
      }
      const reordered = [...visibleIds];
      reordered.splice(currentIndex, 1);
      const targetIndex = Math.max(0, Math.min(evt.newIndex, reordered.length));
      reordered.splice(targetIndex, 0, categoryId);
      const movedIndex = reordered.indexOf(categoryId);
      const beforeCategoryId = reordered[movedIndex + 1] || null;
      const afterCategoryId = movedIndex > 0 ? reordered[movedIndex - 1] : null;

      Promise.resolve(moveCategoryAction(currentListId, categoryId, { beforeCategoryId, afterCategoryId }))
        .catch((error) => {
          console.error('No se pudo mover la categoría:', error);
          notify(t.toastMoveError);
        })
        .finally(finishCategoryDrag);
    };

    containers.forEach((container) => {
      instances.push(Sortable.create(container, {
        group: { name: SORTABLE_GROUP, pull: true, put: true },
        handle: '[data-drag-handle]',
        draggable: '[data-item-id]',
        filter: 'input, textarea, select, option, button, a',
        preventOnFilter: false,
        animation: 180,
        ghostClass: 'cuadernito-sortable-ghost',
        chosenClass: 'cuadernito-sortable-chosen',
        dragClass: 'cuadernito-sortable-drag',
        fallbackClass: 'cuadernito-sortable-fallback',
        fallbackOnBody: true,
        forceFallback: true,
        fallbackTolerance: 4,
        delayOnTouchOnly: true,
        delay: 180,
        touchStartThreshold: 5,
        scroll: true,
        scrollSensitivity: 80,
        scrollSpeed: 14,
        bubbleScroll: true,
        swapThreshold: 0.65,
        emptyInsertThreshold: 12,
        onStart: () => {
          document.body.classList.add('cuadernito-is-dragging');
        },
        onEnd: handleEnd,
      }));
    });

    const categoriesContainer = root.querySelector('[data-categories-container]');
    if (categoriesContainer) {
      instances.push(Sortable.create(categoriesContainer, {
        group: { name: 'cuadernito-categories', pull: false, put: false },
        handle: '[data-category-drag-handle]',
        draggable: '[data-category-group-id]',
        filter: 'input, textarea, select, option, button, a',
        preventOnFilter: false,
        animation: 180,
        ghostClass: 'cuadernito-sortable-ghost',
        chosenClass: 'cuadernito-sortable-chosen',
        dragClass: 'cuadernito-sortable-drag',
        fallbackClass: 'cuadernito-sortable-fallback',
        fallbackOnBody: true,
        forceFallback: true,
        fallbackTolerance: 4,
        delayOnTouchOnly: true,
        delay: 180,
        touchStartThreshold: 5,
        scroll: true,
        scrollSensitivity: 80,
        scrollSpeed: 14,
        bubbleScroll: true,
        swapThreshold: 0.65,
        onStart: () => {
          categoryDragActiveRef.current = true;
          document.body.classList.add('cuadernito-is-dragging');
        },
        onEnd: handleCategoryEnd,
      }));
    }

    sortableInstancesRef.current = instances;

    return () => {
      document.body.classList.remove('cuadernito-is-dragging');
      instances.forEach((instance) => {
        if (instance && typeof instance.destroy === 'function') instance.destroy();
      });
      sortableInstancesRef.current = [];
    };
  }, [displayedKey, listId]);

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
  };

  const handleAddItem = async () => {
    if (inputValue.trim() === "") {
      addToast(translations.emptyItemConfirmMsg);
      return;
    }
    const name = inputValue.trim();
    setInputValue("");
    try {
      await addItemToList(currentList.id, { name, note: translations.placeholderNote });
      addToast(translations.toastNewItem);
    } catch (error) {
      console.error('No se pudo agregar el item:', error);
      setInputValue(name);
    }
  };

  const handlerToggleChecked = (itemId) => {
    const item = currentList.items.find(i => String(i.id) === String(itemId));
    if (!item) return;
    editItemFromList(listId, itemId, { checked: !item.checked });
    addToast(item.checked ? translations.toastItemUnchecked : translations.toastItemChecked);
  };

  const handleChangeListName = (e) => {
    setInputValueListName(e.target.value);
  };

  const handleConfirmListName = async () => {
    if (!currentList) return;
    const trimmed = inputValueListName.trim() || translations.defaultListName;
    setInputValueListName(trimmed);
    if (trimmed !== currentList.name) {
      await editList(currentList.id, { name: trimmed });
      addToast(translations.toastListEdited);
    }
  };

  const handleSaveItemName = (itemId, newName) => {
    editItemFromList(listId, itemId, { name: newName });
    addToast(translations.toastItemNameEdited);
  };

  const handleFocusListName = (e) => e.target.select();

  const handleKeyDownListName = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.target.blur();
    }
  };

  const handleToggleSelectItem = useCallback((itemId) => {
    setSelectedItemIds((previous) => {
      const next = new Set(previous);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedItemIds(new Set());
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedItemIds(new Set(visibleItems.map((item) => item.id)));
  }, [visibleItems]);

  const allVisibleSelected = visibleItems.length > 0 && visibleItems.every((item) => selectedItemIds.has(item.id));

  const getOrderedSelectedIds = useCallback(() => {
    const ordered = [];
    categories.forEach((category) => {
      (itemsByCategory.get(category.id) || []).forEach((entry) => {
        if (selectedItemIds.has(entry.id)) ordered.push(entry.id);
      });
    });
    return ordered;
  }, [categories, itemsByCategory, selectedItemIds]);

  const handleOpenMoveModal = () => {
    if (selectedItemIds.size > 0) setShowMoveModal(true);
  };

  const handleMoveSelectedToCategory = async (targetCategoryId) => {
    const orderedIds = getOrderedSelectedIds();
    setShowMoveModal(false);
    if (orderedIds.length === 0) return;
    try {
      const result = await moveItems(listId, orderedIds, targetCategoryId);
      setSelectedItemIds(new Set());
      if (result?.moved) {
        addToast(translations.toastCategoryChanged);
      }
    } catch (error) {
      console.error('No se pudieron mover los items:', error);
      addToast(translations.toastMoveError);
    }
  };

  const handleMoveItemByKeyboard = useCallback((itemId, delta) => {
    const item = items.find((entry) => entry.id === itemId);
    if (!item) return;
    const fullCategoryItems = itemsByCategory.get(item.categoryId) || [];
    const visibleCategoryItems = hideChecked
      ? fullCategoryItems.filter((entry) => !entry.checked)
      : fullCategoryItems;
    const visibleIndex = visibleCategoryItems.findIndex((entry) => entry.id === itemId);
    const targetVisible = visibleCategoryItems[visibleIndex + delta];
    if (visibleIndex === -1 || !targetVisible) return;

    let targetIndex;
    if (!hideChecked) {
      targetIndex = visibleIndex + delta;
    } else {
      const fullWithoutItem = fullCategoryItems.filter((entry) => entry.id !== itemId);
      const targetPosition = fullWithoutItem.findIndex((entry) => entry.id === targetVisible.id);
      targetIndex = delta < 0 ? targetPosition : targetPosition + 1;
    }

    Promise.resolve(moveItem(listId, itemId, item.categoryId, targetIndex))
      .then((result) => {
        if (result?.undo) {
          addToast(translations.toastItemMoved.replace('{name}', item.name));
        }
      })
      .catch((error) => {
        console.error('No se pudo mover el item con el teclado:', error);
        addToast(translations.toastMoveError);
      });
  }, [items, itemsByCategory, hideChecked, listId, moveItem, addToast, translations]);

  const handleMoveCategoryByKeyboard = useCallback((event, categoryId) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    event.stopPropagation();

    const visibleIds = displayedCategories.map((category) => category.id);
    const currentIndex = visibleIds.indexOf(categoryId);
    if (currentIndex === -1) return;
    const targetIndex = currentIndex + (event.key === 'ArrowUp' ? -1 : 1);
    if (targetIndex < 0 || targetIndex >= visibleIds.length) return;

    const reordered = [...visibleIds];
    reordered.splice(currentIndex, 1);
    reordered.splice(targetIndex, 0, categoryId);
    const movedIndex = reordered.indexOf(categoryId);
    const beforeCategoryId = reordered[movedIndex + 1] || null;
    const afterCategoryId = movedIndex > 0 ? reordered[movedIndex - 1] : null;

    Promise.resolve(moveCategory(listId, categoryId, { beforeCategoryId, afterCategoryId }))
      .then((result) => {
        if (result?.moved) addToast(translations.toastCategoryReordered);
      })
      .catch((error) => {
        console.error('No se pudo mover la categoría con el teclado:', error);
        addToast(translations.toastMoveError);
      });
  }, [displayedCategories, listId, moveCategory, addToast, translations]);

  const handleDeleteSelected = async () => {
    const ids = [...selectedItemIds];
    if (ids.length === 0) return;
    try {
      const result = await deleteItemsFromList(listId, ids);
      setSelectedItemIds(new Set());
      if (result?.undo) {
        addUndoToast(
          translations.toastItemsDeleted.replace('{count}', String(result.count ?? ids.length)),
          result.undo,
        );
      }
    } catch (error) {
      console.error('No se pudieron eliminar los items:', error);
    }
  };

  const handleCategoryTagClick = (categoryId) => {
    if (categoryDragActiveRef.current) return;
    setGroupCategoryId(categoryId);
  };

  const handleOpenSaveAsNew = () => {
    setShowSaveTemplateModal(true);
  };

  const handleSaveAsNewTemplate = async (newTemplateId) => {
    await editList(currentList.id, {
      templateId: newTemplateId,
      originalCategories: categoriesSnapshot,
    });
  };

  const handleUpdateTemplate = async () => {
    const template = userTemplates.find(t => String(t.id) === String(currentList.templateId));
    if (!template) return;
    await updateUserTemplate(template.id, { categories: categoriesSnapshot });
    await editList(currentList.id, { originalCategories: categoriesSnapshot });
    addToast(translations.toastTemplateUpdated);
  };

  const handleGroupCategoryMove = async (targetCategoryId) => {
    if (!groupCategoryId || !currentList) {
      setGroupCategoryId(null);
      return;
    }
    const sourceCategoryId = groupCategoryId;
    setGroupCategoryId(null);
    if (sourceCategoryId === targetCategoryId) return;
    try {
      const result = await moveItemsFromCategory(listId, sourceCategoryId, targetCategoryId);
      if (result?.moved) {
        addToast(translations.toastCategoryChanged);
      }
    } catch (error) {
      console.error('No se pudieron mover los items de categoría:', error);
      addToast(translations.toastMoveError);
    }
  };

  if (!currentList) {
    return <div>{translations.loadingLabel}</div>;
  }

  const groupCategory = groupCategoryId
    ? categories.find((category) => category.id === groupCategoryId) || null
    : null;
  const listSummary = translations.listSummaryLabel
    .replace('{date}', currentList.createdDate)
    .replace('{items}', String(listStats.total))
    .replace('{categories}', String(listStats.categories));

  return (
    <>
      <NotebookSheet ref={sheetRef}>
        <ModalMoveItemsToCategory
          isOpen={showMoveModal || !!groupCategory}
          onClose={() => {
            setShowMoveModal(false);
            setGroupCategoryId(null);
          }}
          listId={listId}
          categories={categories}
          selectedCount={
            groupCategory
              ? (itemsByCategory.get(groupCategory.id) || []).length
              : selectedItemIds.size
          }
          onMove={groupCategory ? handleGroupCategoryMove : handleMoveSelectedToCategory}
        />

        <RowButtonInput
          placeholder={translations.placeholderEditList}
          textValue={inputValueListName || ''}
          setTextValue={setInputValueListName}
          handleAction={handleChangeListName}
          ref={inputEditListRef}
          onFocus={handleFocusListName}
          onKeyDown={handleKeyDownListName}
          onBlur={handleConfirmListName}
          multiline
        />
        <RowLabel text={listSummary} />

        {items.length > 0 && (
          <div className={styles.checkedBar}>
            <span className={styles.checkedCounter} aria-live="polite">
              {translations.checkedCounterLabel
                .replace('{done}', String(checkedCount))
                .replace('{total}', String(items.length))}
            </span>
            <div className={styles.checkedActions}>
              <button
                type="button"
                className={styles.checkedAction}
                onClick={() => setHideChecked((previous) => !previous)}
                aria-pressed={hideChecked}
                disabled={checkedCount === 0}
              >
                {hideChecked ? translations.showChecked : translations.hideChecked}
              </button>
            </div>
          </div>
        )}

        <SaveTemplateModal
          isOpen={showSaveTemplateModal}
          onClose={() => setShowSaveTemplateModal(false)}
          listCategories={categories}
          currentTemplateId={null}
          onSaveAsNew={handleSaveAsNewTemplate}
        />

        <AddItemButton
          placeholder={translations.placeholderNewItem}
          value={inputValue}
          onChange={handleInputChange}
          onAdd={handleAddItem}
        />

        <div data-categories-container>
          {displayedCategories.map(category => {
            const itemsInCategory = visibleItemsByCategory.get(category.id) || [];
            const isCollapsed = collapsedCategoryIds.has(category.id);
            const categoryLabel = catName(category);
            return (
              <div key={category.id} className={styles.categoryGroup} data-category-group-id={category.id}>
                <RowNormal>
                  <div className={styles.categoryHeader}>
                    <div
                      className={styles.categoryTagWrapper}
                      data-category-drag-handle="true"
                      title={translations.dragCategoryHint}
                      tabIndex={0}
                      role="group"
                      aria-label={translations.reorderCategoryLabel.replace('{name}', categoryLabel)}
                      onKeyDown={(event) => handleMoveCategoryByKeyboard(event, category.id)}
                    >
                      <CategoryTag
                        text={categoryLabel}
                        color={categoriesColors[category.colorId] || '#fff'}
                        onClick={() => handleCategoryTagClick(category.id)}
                        trailing={(
                          <span className={styles.categoryActions}>
                            <span className={styles.categoryDragIcon} aria-hidden="true">
                              <DragHandIcon />
                            </span>
                            <button
                              type="button"
                              className={styles.collapseButton}
                              onClick={(event) => {
                                event.stopPropagation();
                                toggleCategoryCollapsed(category.id);
                              }}
                              onKeyDown={(event) => event.stopPropagation()}
                              aria-expanded={!isCollapsed}
                              aria-label={(isCollapsed ? translations.expandCategoryLabel : translations.collapseCategoryLabel)
                                .replace('{name}', categoryLabel)}
                              title={(isCollapsed ? translations.expandCategoryLabel : translations.collapseCategoryLabel)
                                .replace('{name}', categoryLabel)}
                            >
                              {isCollapsed ? <FiChevronDown aria-hidden="true" /> : <FiChevronUp aria-hidden="true" />}
                            </button>
                          </span>
                        )}
                      />
                    </div>
                  </div>
                </RowNormal>
                <div
                  className={`${styles.itemsList} ${isCollapsed ? styles.itemsListCollapsed : ''}`}
                  data-category-id={category.id}
                >
                  {!isCollapsed && itemsInCategory.map(item => (
                    <ListItem
                      text={item.name}
                      key={item.id}
                      id={item.id}
                      checked={item.checked}
                      selected={selectedItemIds.has(item.id)}
                      toggleChecked={handlerToggleChecked}
                      onToggleSelect={handleToggleSelectItem}
                      onSaveItemName={handleSaveItemName}
                      onMoveByKeyboard={handleMoveItemByKeyboard}
                      dragLabel={translations.dragItemHint}
                      reorderLabel={translations.reorderItemLabel.replace('{name}', item.name)}
                      editLabel={translations.ViewItemTitle}
                      selectLabel={translations.selectItemHint}
                      deselectLabel={translations.deselectItemHint}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {items.length === 0 && (
          <RowLabel text={translations.noItemMessage} />
        )}
        {items.length > 0 && visibleItems.length === 0 && (
          <RowLabel text={translations.hiddenCheckedEmpty} />
        )}

        <section className={styles.templateSection} aria-labelledby="list-template-title">
          <h3 id="list-template-title" className={styles.templateTitle}>
            {translations.templateSectionTitle}
          </h3>
          <p className={styles.templateName}>
            <span className={styles.templateNameLabel}>{translations.templateCurrentLabel}:</span>{' '}
            <strong>{templateDisplayName || translations.noTemplateText}</strong>
          </p>
          <p className={styles.templateHint}>{templateHint}</p>
          {existingTemplate && (
            <button
              type="button"
              className={styles.templateSecondaryButton}
              onClick={handleOpenSaveAsNew}
            >
              <span>{translations.saveAsNewTemplate}</span>
              <FiSave />
            </button>
          )}
          <button
            type="button"
            className={existingTemplate ? styles.updateButton : styles.saveButton}
            onClick={existingTemplate ? handleUpdateTemplate : handleOpenSaveAsNew}
          >
            <span>{existingTemplate ? translations.updateTemplate : translations.saveTemplateButton}</span>
            {existingTemplate ? <FiRefreshCw /> : <FiSave />}
          </button>
        </section>
      </NotebookSheet>

      {selectedItemIds.size > 0 && (
        <div
          className={styles.selectionBar}
          role="region"
          aria-label={translations.selectionBarLabel}
        >
          <div className={styles.selectionBarTop}>
            <span className={styles.selectionCount}>
              {translations.selectedCountLabel.replace('{count}', String(selectedItemIds.size))}
            </span>
            <button
              type="button"
              className={styles.selectionLink}
              onClick={allVisibleSelected ? handleClearSelection : handleSelectAll}
            >
              {allVisibleSelected ? translations.clearSelection : translations.selectAll}
            </button>
            <button
              type="button"
              className={styles.selectionClose}
              onClick={handleClearSelection}
              aria-label={translations.clearSelection}
              title={translations.clearSelection}
            >
              <FiX />
            </button>
          </div>
          <div className={styles.selectionBarActions}>
            <button type="button" className={styles.selectionMove} onClick={handleOpenMoveModal}>
              <FiMove />
              <span>{translations.moveToLabel}</span>
            </button>
            <button type="button" className={styles.selectionDelete} onClick={handleDeleteSelected}>
              <FiTrash2 />
              <span>{translations.deleteSelectedLabel}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default ViewList;
