import Dexie from 'dexie';

export const LEGACY_STORAGE_KEY = 'cuadernito-data04';
export const DB_NAME = 'cuadernito';
export const BACKUP_APP_ID = 'cuadernito';
export const BACKUP_VERSION = 1;

export const DEFAULT_LANGUAGE = 'es';
export const DEFAULT_THEME_ID = 0;

export const DEFAULT_CATEGORY = {
  name: 'Sin categoría',
  nameEn: 'No category',
  colorId: '0',
};

export const db = new Dexie(DB_NAME);

db.version(1).stores({
  lists: 'id, position, createdAt',
  categories: 'id, listId, [listId+position]',
  items: 'id, listId, categoryId, [listId+categoryId+position]',
  templates: 'id, createdAt',
  settings: 'key',
  meta: 'key',
});

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

export function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isSystemCategory(category) {
  return !!category && (category.isSystem === true || String(category.id) === '0');
}

/** Snapshot of a category without database identifiers (used for templates and change detection). */
export function snapshotCategory(category) {
  const name = category.name ?? category.nameEn ?? '';
  const nameEn = category.nameEn || name;
  return {
    name,
    nameEn,
    colorId: String(category.colorId ?? '0'),
    isSystem: isSystemCategory(category),
  };
}

export function snapshotCategories(categories = []) {
  return categories.map(snapshotCategory);
}

/**
 * Template-relevant category change detection.
 * Only category creation, deletion or renaming counts as a template change;
 * reordering categories (or editing their color) must not flag a change.
 */
export function hasTemplateCategoryChanges(currentCategories = [], originalCategories = []) {
  const toKeys = (categories) => snapshotCategories(categories)
    .map((category) => JSON.stringify([category.name, category.nameEn, category.isSystem]))
    .sort();
  const currentKeys = toKeys(currentCategories);
  const originalKeys = toKeys(originalCategories);
  if (currentKeys.length !== originalKeys.length) return true;
  return currentKeys.some((key, index) => key !== originalKeys[index]);
}

function parseLegacyDate(value) {
  if (!value) return null;
  if (typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const str = String(value);
  const match = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[,\s]+(\d{1,2}):(\d{2}))?/);
  if (match) {
    const [, day, month, year, hour = '0', minute = '0'] = match;
    const d = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? null : d;
}

function sortByPosition(a, b) {
  return (a.position ?? 0) - (b.position ?? 0);
}

async function reassignCategoryPositions(listId, categoryId) {
  const items = await db.items.where('listId').equals(listId).toArray();
  const sorted = items.filter((item) => item.categoryId === categoryId).sort(sortByPosition);
  for (let index = 0; index < sorted.length; index += 1) {
    if (sorted[index].position !== index) {
      await db.items.update(sorted[index].id, { position: index });
    }
  }
}

async function getCategoryOrders(listId, categoryIds) {
  const uniqueIds = [...new Set((categoryIds || []).filter(Boolean))];
  const items = await db.items.where('listId').equals(listId).toArray();
  const orders = {};
  for (const categoryId of uniqueIds) {
    orders[categoryId] = items
      .filter((item) => item.categoryId === categoryId)
      .sort(sortByPosition)
      .map((item) => item.id);
  }
  return orders;
}

/**
 * Restores the exact item order of the given categories (used by undo).
 * Items created after the snapshotted action are kept at the end of their category.
 */
async function restoreCategoryOrders(listId, categoryOrders = {}) {
  const allItems = await db.items.where('listId').equals(listId).toArray();
  const byId = new Map(allItems.map((item) => [item.id, item]));
  const entries = [];
  const orderedIds = new Set();

  for (const [categoryId, ids] of Object.entries(categoryOrders)) {
    const category = await db.categories.get(categoryId);
    if (!category || category.listId !== listId) continue;
    const existingIds = (Array.isArray(ids) ? ids : []).filter((id) => byId.has(id));
    entries.push({ categoryId, ids: existingIds });
    existingIds.forEach((id) => orderedIds.add(id));
  }

  for (const entry of entries) {
    const orderedItems = entry.ids.map((id) => byId.get(id));
    const extras = allItems
      .filter((item) => item.categoryId === entry.categoryId && !orderedIds.has(item.id))
      .sort(sortByPosition);
    const combined = [...orderedItems, ...extras];
    for (let index = 0; index < combined.length; index += 1) {
      const item = combined[index];
      if (item.categoryId !== entry.categoryId || item.position !== index) {
        await db.items.update(item.id, { categoryId: entry.categoryId, position: index });
      }
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Legacy migration (localStorage -> IndexedDB)                               */
/* -------------------------------------------------------------------------- */

async function migrateLegacyData(legacy) {
  const now = new Date().toISOString();

  // 1. User templates (ids are remapped so old list.templateId references stay valid)
  const oldTemplates = Array.isArray(legacy.userTemplates) ? legacy.userTemplates : [];
  const templateIdMap = new Map();
  const templateRows = oldTemplates.map((tpl) => {
    const newId = createId();
    if (tpl && tpl.id !== undefined && tpl.id !== null) {
      templateIdMap.set(String(tpl.id), newId);
    }
    return {
      id: newId,
      name: tpl?.name ?? '',
      nameEn: tpl?.nameEn ?? tpl?.name ?? '',
      description: tpl?.description ?? '',
      descriptionEn: tpl?.descriptionEn ?? tpl?.description ?? '',
      icon: tpl?.icon || 'list',
      categories: Array.isArray(tpl?.categories) ? snapshotCategories(tpl.categories) : [],
      createdAt: now,
    };
  });

  const listRows = [];
  const categoryRows = [];
  const itemRows = [];

  // 2. Lists (oldest UI ordering was `b.id - a.id`, so numeric id desc = newest first)
  const oldLists = Array.isArray(legacy.lists) ? legacy.lists.filter(Boolean) : [];
  const sortedOldLists = [...oldLists].sort((a, b) => {
    const na = Number(a.id);
    const nb = Number(b.id);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return nb - na;
    return String(b.id).localeCompare(String(a.id));
  });

  sortedOldLists.forEach((oldList, listIndex) => {
    const listId = createId();
    const fallbackDate = !Number.isNaN(Number(oldList.id)) ? new Date(Number(oldList.id)) : new Date();
    const createdAt = (parseLegacyDate(oldList.createdDate) || fallbackDate).toISOString();

    let templateId = oldList.templateId ?? null;
    if (templateId !== null && templateIdMap.has(String(templateId))) {
      templateId = templateIdMap.get(String(templateId));
    }

    const rawCategories = Array.isArray(oldList.categories) && oldList.categories.length > 0
      ? oldList.categories
      : [{ id: 0, ...DEFAULT_CATEGORY }];
    const oldSystemCategory = rawCategories.find((cat) => cat && isSystemCategory(cat));
    const orderedOldCategories = oldSystemCategory ? rawCategories : [{ id: 0, ...DEFAULT_CATEGORY }, ...rawCategories];

    const categoryIdMap = new Map();
    let defaultCategoryId = null;
    const newCategories = [];

    orderedOldCategories.forEach((oldCat, index) => {
      if (!oldCat) return;
      const system = isSystemCategory(oldCat) && (oldCat === oldSystemCategory || oldSystemCategory === undefined || String(oldCat.id) === '0');
      const newCatId = createId();
      const cat = {
        id: newCatId,
        listId,
        name: oldCat.name ?? oldCat.nameEn ?? '',
        nameEn: oldCat.nameEn || oldCat.name || '',
        colorId: String(oldCat.colorId ?? '0'),
        isSystem: system,
        position: index,
        createdAt,
      };
      if (system && !defaultCategoryId) defaultCategoryId = newCatId;
      newCategories.push(cat);
      if (oldCat.id !== undefined && oldCat.id !== null) {
        const key = String(oldCat.id);
        if (!categoryIdMap.has(key)) categoryIdMap.set(key, newCatId);
      }
      if (String(oldCat.id) === '0') categoryIdMap.set('0', newCatId);
    });

    if (!defaultCategoryId) {
      const systemCat = {
        id: createId(),
        listId,
        ...DEFAULT_CATEGORY,
        isSystem: true,
        position: 0,
        createdAt,
      };
      newCategories.forEach((cat) => { cat.position += 1; });
      newCategories.unshift(systemCat);
      defaultCategoryId = systemCat.id;
    }

    // 3. Items grouped by category, preserving legacy order semantics
    const oldItems = Array.isArray(oldList.items) ? oldList.items.filter(Boolean) : [];
    const grouped = new Map();
    oldItems.forEach((oldItem) => {
      const oldCatKey = String(oldItem.categoryId ?? 0);
      const targetCatId = categoryIdMap.get(oldCatKey) || defaultCategoryId;
      if (!grouped.has(targetCatId)) grouped.set(targetCatId, []);
      grouped.get(targetCatId).push(oldItem);
    });

    grouped.forEach((groupItems, categoryId) => {
      groupItems.sort((a, b) => {
        const aHas = a.position !== undefined && a.position !== null;
        const bHas = b.position !== undefined && b.position !== null;
        if (aHas && bHas) return Number(a.position) - Number(b.position);
        if (aHas) return -1;
        if (bHas) return 1;
        return Number(b.id) - Number(a.id);
      });
      groupItems.forEach((oldItem, position) => {
        itemRows.push({
          id: createId(),
          listId,
          categoryId,
          name: String(oldItem.name ?? ''),
          position,
          checked: !!oldItem.checked,
          note: oldItem.note ?? '',
        });
      });
    });

    const originalCategories = Array.isArray(oldList._originalCategories) && oldList._originalCategories.length > 0
      ? snapshotCategories(oldList._originalCategories)
      : snapshotCategories(newCategories);

    listRows.push({
      id: listId,
      name: String(oldList.name ?? ''),
      createdAt,
      templateId,
      defaultCategoryId,
      originalCategories,
      position: listIndex,
    });

    categoryRows.push(...newCategories);
  });

  if (templateRows.length) await db.templates.bulkAdd(templateRows);
  if (listRows.length) await db.lists.bulkAdd(listRows);
  if (categoryRows.length) await db.categories.bulkAdd(categoryRows);
  if (itemRows.length) await db.items.bulkAdd(itemRows);

  const legacySettings = legacy.userSettings || {};
  await db.settings.put(normalizeSettings({
    language: legacySettings.language,
    themeId: legacySettings.themeId,
  }));
}

function normalizeSettings(raw) {
  return {
    key: 'userSettings',
    language: raw?.language === 'en' ? 'en' : DEFAULT_LANGUAGE,
    themeId: raw?.themeId ?? DEFAULT_THEME_ID,
  };
}

let initPromise = null;

export function initDatabase() {
  if (!initPromise) initPromise = runInit();
  return initPromise;
}

async function runInit() {
  if (!db.isOpen()) await db.open();

  const migrated = await db.meta.get('legacyMigrated');
  if (migrated) return;

  let legacy = null;
  let parseError = null;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LEGACY_STORAGE_KEY) : null;
    if (raw) legacy = JSON.parse(raw);
  } catch (error) {
    parseError = error;
    console.error('No se pudieron leer los datos antiguos de localStorage:', error);
  }

  await db.transaction('rw', db.lists, db.categories, db.items, db.templates, db.settings, db.meta, async () => {
    if (legacy && typeof legacy === 'object') {
      await migrateLegacyData(legacy);
    }
    const settings = await db.settings.get('userSettings');
    if (!settings) await db.settings.put(normalizeSettings({}));
    await db.meta.put({
      key: 'legacyMigrated',
      value: true,
      migratedAt: new Date().toISOString(),
      hadLegacyData: !!legacy,
      parseError: parseError ? String(parseError.message || parseError) : null,
    });
  });
}

/* -------------------------------------------------------------------------- */
/* Lists                                                                      */
/* -------------------------------------------------------------------------- */

export async function createList({ name, templateId = null, categories = [] }) {
  const now = new Date().toISOString();
  return db.transaction('rw', db.lists, db.categories, async () => {
    const currentLists = await db.lists.toArray();
    const position = currentLists.length > 0
      ? Math.min(...currentLists.map((list) => list.position ?? 0)) - 1
      : 0;

    const listId = createId();
    const defaultCategory = {
      id: createId(),
      listId,
      ...DEFAULT_CATEGORY,
      isSystem: true,
      position: 0,
      createdAt: now,
    };
    const extraCategories = categories
      .filter((cat) => cat && !isSystemCategory(cat))
      .map((cat, index) => ({
        id: createId(),
        listId,
        name: cat.name ?? cat.nameEn ?? '',
        nameEn: cat.nameEn || cat.name || '',
        colorId: String(cat.colorId ?? '0'),
        isSystem: false,
        position: index + 1,
        createdAt: now,
      }));

    const allCategories = [defaultCategory, ...extraCategories];
    const list = {
      id: listId,
      name,
      createdAt: now,
      templateId,
      defaultCategoryId: defaultCategory.id,
      originalCategories: snapshotCategories(allCategories),
      position,
    };

    await db.lists.add(list);
    await db.categories.bulkAdd(allCategories);
    return { ...list, categories: allCategories, items: [] };
  });
}

export async function editList(listId, updatedFields) {
  const updates = {};
  if (updatedFields?.name !== undefined) updates.name = updatedFields.name;
  if (updatedFields?.templateId !== undefined) updates.templateId = updatedFields.templateId;
  if (updatedFields?.originalCategories !== undefined) updates.originalCategories = updatedFields.originalCategories;
  if (Object.keys(updates).length === 0) return;
  await db.lists.update(listId, updates);
}

export async function deleteList(listId) {
  return db.transaction('rw', db.lists, db.categories, db.items, async () => {
    const list = await db.lists.get(listId);
    if (!list) return { undo: null };
    const categories = await db.categories.where('listId').equals(listId).toArray();
    const items = await db.items.where('listId').equals(listId).toArray();
    await db.items.where('listId').equals(listId).delete();
    await db.categories.where('listId').equals(listId).delete();
    await db.lists.delete(listId);
    return {
      undo: {
        type: 'restore-list',
        list,
        categories,
        items,
      },
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Items                                                                      */
/* -------------------------------------------------------------------------- */

export async function addItemToList(listId, newItem) {
  return db.transaction('rw', db.lists, db.categories, db.items, async () => {
    const list = await db.lists.get(listId);
    if (!list) throw new Error('List not found');

    let categoryId = newItem?.categoryId;
    if (categoryId) {
      const category = await db.categories.get(categoryId);
      if (!category || category.listId !== listId) categoryId = null;
    }
    if (!categoryId) categoryId = list.defaultCategoryId;

    const categoryItems = await db.items
      .where('listId').equals(listId)
      .filter((item) => item.categoryId === categoryId)
      .toArray();
    const maxPosition = categoryItems.length > 0
      ? Math.max(...categoryItems.map((item) => item.position ?? 0))
      : -1;

    const item = {
      id: newItem?.id || createId(),
      listId,
      categoryId,
      name: newItem?.name ?? '',
      position: maxPosition + 1,
      checked: !!newItem?.checked,
      note: newItem?.note ?? '',
    };
    await db.items.add(item);
    return item;
  });
}

export async function editItemFromList(listId, itemId, editedFields) {
  return db.transaction('rw', db.items, db.categories, async () => {
    const item = await db.items.get(itemId);
    if (!item || item.listId !== listId) return;

    const updates = {};
    for (const field of ['name', 'checked', 'note', 'categoryId', 'position']) {
      if (editedFields?.[field] !== undefined) updates[field] = editedFields[field];
    }
    if (updates.categoryId === item.categoryId) delete updates.categoryId;

    if (updates.categoryId) {
      const targetCategory = await db.categories.get(updates.categoryId);
      if (!targetCategory || targetCategory.listId !== listId) {
        throw new Error('Invalid target category');
      }
      const targetItems = await db.items
        .where('listId').equals(listId)
        .filter((candidate) => candidate.categoryId === updates.categoryId)
        .toArray();
      updates.position = targetItems.length > 0
        ? Math.max(...targetItems.map((candidate) => candidate.position ?? 0)) + 1
        : 0;
      const previousCategoryId = item.categoryId;
      await db.items.update(itemId, updates);
      await reassignCategoryPositions(listId, previousCategoryId);
      return;
    }

    if (Object.keys(updates).length > 0) {
      await db.items.update(itemId, updates);
    }
  });
}

export async function deleteItemFromList(listId, itemId) {
  return db.transaction('rw', db.items, db.categories, async () => {
    const item = await db.items.get(itemId);
    if (!item || item.listId !== listId) return { item: null, undo: null };
    const categoryOrders = await getCategoryOrders(listId, [item.categoryId]);
    await db.items.delete(itemId);
    await reassignCategoryPositions(listId, item.categoryId);
    return {
      item,
      undo: {
        type: 'restore-items',
        listId,
        items: [item],
        categoryOrders,
      },
    };
  });
}

export async function deleteItemsFromList(listId, itemIds) {
  return db.transaction('rw', db.lists, db.items, db.categories, async () => {
    const list = await db.lists.get(listId);
    if (!list) return { count: 0, undo: null };
    const ids = [...new Set(itemIds || [])];
    if (ids.length === 0) return { count: 0, undo: null };

    const allItems = await db.items.where('listId').equals(listId).toArray();
    const byId = new Map(allItems.map((item) => [item.id, item]));
    const deleting = ids.map((id) => byId.get(id)).filter(Boolean);
    if (deleting.length === 0) return { count: 0, undo: null };

    const affectedCategories = [...new Set(deleting.map((item) => item.categoryId).filter(Boolean))];
    const categoryOrders = await getCategoryOrders(listId, affectedCategories);
    await db.items.bulkDelete(deleting.map((item) => item.id));
    for (const categoryId of affectedCategories) {
      await reassignCategoryPositions(listId, categoryId);
    }
    return {
      count: deleting.length,
      undo: {
        type: 'restore-items',
        listId,
        items: deleting,
        categoryOrders,
      },
    };
  });
}

export async function setAllItemsChecked(listId, checked) {
  return db.transaction('rw', db.items, async () => {
    const items = await db.items.where('listId').equals(listId).toArray();
    const value = !!checked;
    let changed = 0;
    for (const item of items) {
      if (!!item.checked !== value) {
        await db.items.update(item.id, { checked: value });
        changed += 1;
      }
    }
    return changed;
  });
}

export async function deleteCheckedItems(listId) {
  const checkedIds = await db.items
    .where('listId').equals(listId)
    .filter((item) => !!item.checked)
    .primaryKeys();
  if (checkedIds.length === 0) return { count: 0, undo: null };
  return deleteItemsFromList(listId, checkedIds);
}

/**
 * Moves an item inside its category or to another category at a given index.
 * Positions are recalculated for every affected category.
 */
export async function moveItem(listId, itemId, toCategoryId, toIndex) {
  return db.transaction('rw', db.items, db.categories, async () => {
    const item = await db.items.get(itemId);
    if (!item || item.listId !== listId) return null;

    const targetCategory = await db.categories.get(toCategoryId);
    if (!targetCategory || targetCategory.listId !== listId) {
      throw new Error('Invalid target category');
    }

    const allItems = await db.items.where('listId').equals(listId).toArray();
    const fromCategoryId = item.categoryId;

    if (fromCategoryId === toCategoryId) {
      const ordered = allItems.filter((candidate) => candidate.categoryId === toCategoryId).sort(sortByPosition);
      const currentIndex = ordered.findIndex((candidate) => candidate.id === itemId);
      if (currentIndex === -1) return null;
      const targetIndex = Number.isInteger(toIndex)
        ? Math.max(0, Math.min(toIndex, ordered.length - 1))
        : ordered.length - 1;
      if (currentIndex === targetIndex) return { moved: false };
      const categoryOrders = await getCategoryOrders(listId, [toCategoryId]);
      const [moved] = ordered.splice(currentIndex, 1);
      ordered.splice(targetIndex, 0, moved);
      for (let index = 0; index < ordered.length; index += 1) {
        if (ordered[index].position !== index) {
          await db.items.update(ordered[index].id, { position: index });
        }
      }
      return { moved: false, undo: { type: 'restore-move', listId, categoryOrders } };
    }

    const categoryOrders = await getCategoryOrders(listId, [fromCategoryId, toCategoryId]);
    const targetItems = allItems.filter((candidate) => candidate.categoryId === toCategoryId).sort(sortByPosition);
    const insertAt = Number.isInteger(toIndex)
      ? Math.max(0, Math.min(toIndex, targetItems.length))
      : targetItems.length;
    targetItems.splice(insertAt, 0, { ...item, categoryId: toCategoryId });
    for (let index = 0; index < targetItems.length; index += 1) {
      await db.items.update(targetItems[index].id, { categoryId: toCategoryId, position: index });
    }
    await reassignCategoryPositions(listId, fromCategoryId);
    return { moved: true, undo: { type: 'restore-move', listId, categoryOrders } };
  });
}

/** Moves several items (from any category) to the end of a target category, preserving the given order. */
export async function moveItems(listId, itemIds, toCategoryId) {
  return db.transaction('rw', db.items, db.categories, async () => {
    const ids = [...new Set(itemIds || [])];
    if (ids.length === 0) return { moved: false, count: 0 };

    const targetCategory = await db.categories.get(toCategoryId);
    if (!targetCategory || targetCategory.listId !== listId) {
      throw new Error('Invalid target category');
    }

    const allItems = await db.items.where('listId').equals(listId).toArray();
    const byId = new Map(allItems.map((item) => [item.id, item]));
    const moving = ids.map((id) => byId.get(id)).filter(Boolean);
    if (moving.length === 0) return { moved: false, count: 0 };

    const movedAcross = moving.some((item) => item.categoryId !== toCategoryId);
    if (!movedAcross) return { moved: false, count: moving.length };

    const movingIds = new Set(moving.map((item) => item.id));
    const affectedCategories = new Set(
      [...moving.map((item) => item.categoryId), toCategoryId].filter(Boolean),
    );
    const categoryOrders = await getCategoryOrders(listId, [...affectedCategories]);

    const targetRemaining = allItems
      .filter((item) => item.categoryId === toCategoryId && !movingIds.has(item.id))
      .sort(sortByPosition);
    const newTargetItems = [
      ...targetRemaining,
      ...moving.map((item) => ({ ...item, categoryId: toCategoryId })),
    ];
    for (let index = 0; index < newTargetItems.length; index += 1) {
      const entry = newTargetItems[index];
      const original = byId.get(entry.id);
      if (!original || original.categoryId !== toCategoryId || original.position !== index) {
        await db.items.update(entry.id, { categoryId: toCategoryId, position: index });
      }
    }

    for (const categoryId of affectedCategories) {
      if (categoryId === toCategoryId) continue;
      const remaining = allItems
        .filter((item) => item.categoryId === categoryId && !movingIds.has(item.id))
        .sort(sortByPosition);
      for (let index = 0; index < remaining.length; index += 1) {
        if (remaining[index].position !== index) {
          await db.items.update(remaining[index].id, { position: index });
        }
      }
    }

    return {
      moved: true,
      count: moving.length,
      undo: { type: 'restore-move', listId, categoryOrders },
    };
  });
}

/** Moves every item of one category to another one (appended at the end). */
export async function moveItemsFromCategory(listId, fromCategoryId, toCategoryId) {
  if (fromCategoryId === toCategoryId) return { moved: false, undo: null };
  return db.transaction('rw', db.items, db.categories, async () => {
    const fromCategory = await db.categories.get(fromCategoryId);
    const toCategory = await db.categories.get(toCategoryId);
    if (!fromCategory || !toCategory || fromCategory.listId !== listId || toCategory.listId !== listId) {
      return { moved: false, undo: null };
    }

    const allItems = await db.items.where('listId').equals(listId).toArray();
    const sourceItems = allItems.filter((item) => item.categoryId === fromCategoryId).sort(sortByPosition);
    if (sourceItems.length === 0) return { moved: false, undo: null };
    const categoryOrders = await getCategoryOrders(listId, [fromCategoryId, toCategoryId]);
    const targetItems = allItems.filter((item) => item.categoryId === toCategoryId).sort(sortByPosition);

    const combined = [...targetItems, ...sourceItems];
    for (let index = 0; index < combined.length; index += 1) {
      const entry = combined[index];
      if (entry.categoryId !== toCategoryId || entry.position !== index) {
        await db.items.update(entry.id, { categoryId: toCategoryId, position: index });
      }
    }
    return {
      moved: true,
      count: sourceItems.length,
      undo: { type: 'restore-move', listId, categoryOrders },
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Categories                                                                 */
/* -------------------------------------------------------------------------- */

export async function addListCategory(listId, newCategory) {
  return db.transaction('rw', db.categories, async () => {
    const existing = await db.categories.where('listId').equals(listId).toArray();
    const position = existing.length > 0
      ? Math.max(...existing.map((category) => category.position ?? 0)) + 1
      : 0;
    const category = {
      id: newCategory?.id || createId(),
      listId,
      name: newCategory?.name ?? newCategory?.nameEn ?? '',
      nameEn: newCategory?.nameEn || newCategory?.name || '',
      colorId: String(newCategory?.colorId ?? '0'),
      isSystem: false,
      position,
      createdAt: new Date().toISOString(),
    };
    await db.categories.add(category);
    return category;
  });
}

export async function editListCategory(listId, categoryId, updatedFields) {
  const category = await db.categories.get(categoryId);
  if (!category || category.listId !== listId) return;
  const updates = {};
  if (updatedFields?.name !== undefined) updates.name = updatedFields.name;
  if (updatedFields?.nameEn !== undefined) updates.nameEn = updatedFields.nameEn;
  if (updatedFields?.colorId !== undefined) updates.colorId = String(updatedFields.colorId);
  if (category.isSystem) {
    // The default "Sin categoría" bucket keeps its name, only color edits would be irrelevant.
    delete updates.name;
    delete updates.nameEn;
  }
  if (Object.keys(updates).length > 0) await db.categories.update(categoryId, updates);
}

/** Reorders a category relative to a visible neighbour (beforeCategoryId or afterCategoryId). */
export async function moveCategory(listId, categoryId, { beforeCategoryId = null, afterCategoryId = null } = {}) {
  return db.transaction('rw', db.categories, async () => {
    const categories = await db.categories.where('listId').equals(listId).sortBy('position');
    const moving = categories.find((category) => category.id === categoryId);
    if (!moving) return { moved: false };

    const remaining = categories.filter((category) => category.id !== categoryId);
    let insertIndex = -1;
    if (beforeCategoryId && beforeCategoryId !== categoryId) {
      const index = remaining.findIndex((category) => category.id === beforeCategoryId);
      if (index === -1) return { moved: false };
      insertIndex = index;
    } else if (afterCategoryId && afterCategoryId !== categoryId) {
      const index = remaining.findIndex((category) => category.id === afterCategoryId);
      if (index === -1) return { moved: false };
      insertIndex = index + 1;
    }
    if (insertIndex === -1) return { moved: false };

    remaining.splice(insertIndex, 0, moving);
    const unchanged = remaining.every((category, index) => category.id === categories[index].id);
    if (unchanged) return { moved: false };

    for (let index = 0; index < remaining.length; index += 1) {
      if (remaining[index].position !== index) {
        await db.categories.update(remaining[index].id, { position: index });
      }
    }
    return { moved: true };
  });
}

export async function deleteListCategory(listId, categoryId) {
  return db.transaction('rw', db.lists, db.categories, db.items, async () => {
    const category = await db.categories.get(categoryId);
    const list = await db.lists.get(listId);
    if (!category || category.listId !== listId || category.isSystem || !list) return null;

    const defaultCategoryId = list.defaultCategoryId;
    const affectedCategories = [categoryId, defaultCategoryId].filter(Boolean);
    const categoryOrders = await getCategoryOrders(listId, affectedCategories);
    const undo = {
      type: 'restore-category',
      listId,
      category,
      categoryOrders,
    };

    if (defaultCategoryId && defaultCategoryId !== categoryId) {
      const allItems = await db.items.where('listId').equals(listId).toArray();
      const sourceItems = allItems.filter((item) => item.categoryId === categoryId).sort(sortByPosition);
      const targetItems = allItems.filter((item) => item.categoryId === defaultCategoryId).sort(sortByPosition);
      const combined = [...targetItems, ...sourceItems];
      for (let index = 0; index < targetItems.length; index += 1) {
        if (combined[index].position !== index) {
          await db.items.update(combined[index].id, { position: index });
        }
      }
      for (let index = targetItems.length; index < combined.length; index += 1) {
        await db.items.update(combined[index].id, { categoryId: defaultCategoryId, position: index });
      }
    }
    await db.categories.delete(categoryId);
    return { category, undo };
  });
}

async function categoryOrdersAreRestorable(listId, categoryOrders = {}, extraCategoryIds = []) {
  const extra = new Set(extraCategoryIds);
  for (const categoryId of Object.keys(categoryOrders)) {
    if (extra.has(categoryId)) continue;
    const category = await db.categories.get(categoryId);
    if (!category || category.listId !== listId) return false;
  }
  return true;
}

/**
 * Applies an undo token returned by delete/move operations.
 * Every check happens before writing, inside a single transaction, so a failed
 * undo leaves the database untouched and returns false.
 */
export async function restoreUndo(token) {
  if (!token || typeof token !== 'object' || !token.type) return false;
  return db.transaction('rw', db.lists, db.categories, db.items, db.templates, async () => {
    if (token.type === 'restore-list') {
      if (!token.list?.id) return false;
      if (await db.lists.get(token.list.id)) return false;
      const categories = Array.isArray(token.categories) ? token.categories : [];
      const items = Array.isArray(token.items) ? token.items : [];
      const categoryIds = new Set();
      for (const category of categories) {
        if (!category?.id || categoryIds.has(category.id)) return false;
        if (category.listId !== token.list.id) return false;
        if (await db.categories.get(category.id)) return false;
        categoryIds.add(category.id);
      }
      for (const item of items) {
        if (!item?.id || item.listId !== token.list.id) return false;
        if (await db.items.get(item.id)) return false;
        if (!categoryIds.has(item.categoryId)) return false;
      }
      await db.lists.add(token.list);
      if (categories.length) await db.categories.bulkAdd(categories);
      if (items.length) await db.items.bulkAdd(items);
      return true;
    }

    if (token.type === 'restore-template') {
      if (!token.template?.id) return false;
      if (await db.templates.get(token.template.id)) return false;
      const links = Array.isArray(token.listLinks) ? token.listLinks : [];
      for (const link of links) {
        if (!link?.listId) return false;
        const list = await db.lists.get(link.listId);
        if (!list) return false;
        if (list.templateId !== null && list.templateId !== undefined) return false;
      }
      await db.templates.add(token.template);
      for (const link of links) {
        await db.lists.update(link.listId, { templateId: link.templateId });
      }
      return true;
    }

    const list = token.listId ? await db.lists.get(token.listId) : null;
    if (!list) return false;

    if (token.type === 'restore-items') {
      const items = Array.isArray(token.items) ? token.items : [];
      if (items.length === 0) return false;
      if (!(await categoryOrdersAreRestorable(token.listId, token.categoryOrders || {}))) return false;
      for (const item of items) {
        if (!item?.id || item.listId !== token.listId) return false;
        if (await db.items.get(item.id)) return false;
        const category = item.categoryId ? await db.categories.get(item.categoryId) : null;
        if (!category || category.listId !== token.listId) return false;
      }
      await db.items.bulkAdd(items);
      await restoreCategoryOrders(token.listId, token.categoryOrders || {});
      return true;
    }

    if (token.type === 'restore-category') {
      if (!token.category?.id || token.category.listId !== token.listId) return false;
      if (await db.categories.get(token.category.id)) return false;
      if (!(await categoryOrdersAreRestorable(token.listId, token.categoryOrders || {}, [token.category.id]))) {
        return false;
      }
      await db.categories.add(token.category);
      await restoreCategoryOrders(token.listId, token.categoryOrders || {});
      return true;
    }

    if (token.type === 'restore-move') {
      if (!(await categoryOrdersAreRestorable(token.listId, token.categoryOrders || {}))) return false;
      await restoreCategoryOrders(token.listId, token.categoryOrders || {});
      return true;
    }

    return false;
  });
}

export async function restoreItem(token) {
  if (!token || token.type !== 'restore-items') return false;
  return restoreUndo(token);
}

export async function restoreItems(token) {
  if (!token || token.type !== 'restore-items') return false;
  return restoreUndo(token);
}

export async function restoreCategory(token) {
  if (!token || token.type !== 'restore-category') return false;
  return restoreUndo(token);
}

export async function restoreList(token) {
  if (!token || token.type !== 'restore-list') return false;
  return restoreUndo(token);
}

export async function restoreTemplate(token) {
  if (!token || token.type !== 'restore-template') return false;
  return restoreUndo(token);
}

export async function restoreMove(token) {
  if (!token || token.type !== 'restore-move') return false;
  return restoreUndo(token);
}

/* -------------------------------------------------------------------------- */
/* Templates                                                                  */
/* -------------------------------------------------------------------------- */

export async function addUserTemplate(template) {
  const row = {
    id: template?.id || createId(),
    name: template?.name ?? '',
    nameEn: template?.nameEn ?? template?.name ?? '',
    description: template?.description ?? '',
    descriptionEn: template?.descriptionEn ?? template?.description ?? '',
    icon: template?.icon || 'list',
    categories: snapshotCategories(template?.categories || []),
    createdAt: new Date().toISOString(),
  };
  await db.templates.add(row);
  return row;
}

export async function updateUserTemplate(templateId, updatedFields) {
  const existing = await db.templates.get(templateId);
  if (!existing) return;
  const updates = {};
  for (const field of ['name', 'nameEn', 'description', 'descriptionEn', 'icon']) {
    if (updatedFields?.[field] !== undefined) updates[field] = updatedFields[field];
  }
  if (updatedFields?.categories !== undefined) {
    updates.categories = snapshotCategories(updatedFields.categories);
  }
  if (Object.keys(updates).length > 0) await db.templates.update(templateId, updates);
}

export async function deleteUserTemplate(templateId) {
  return db.transaction('rw', db.templates, db.lists, async () => {
    const template = await db.templates.get(templateId);
    if (!template) return null;
    const linkedLists = (await db.lists.toArray()).filter((list) => list.templateId === templateId);
    for (const list of linkedLists) {
      await db.lists.update(list.id, { templateId: null });
    }
    await db.templates.delete(templateId);
    return {
      template,
      undo: {
        type: 'restore-template',
        template,
        listLinks: linkedLists.map((list) => ({ listId: list.id, templateId })),
      },
    };
  });
}

export async function duplicateUserTemplate(templateId) {
  return db.transaction('rw', db.templates, async () => {
    const existing = await db.templates.get(templateId);
    if (!existing) return null;
    const row = {
      ...existing,
      id: createId(),
      name: `${existing.name} (copia)`,
      nameEn: `${existing.nameEn || existing.name} (copy)`,
      description: existing.description ?? '',
      descriptionEn: existing.descriptionEn || existing.description || '',
      categories: snapshotCategories(existing.categories || []),
      createdAt: new Date().toISOString(),
    };
    await db.templates.add(row);
    return row;
  });
}

/* -------------------------------------------------------------------------- */
/* Settings                                                                   */
/* -------------------------------------------------------------------------- */

export async function saveUserSettings(updatedSettings) {
  const current = (await db.settings.get('userSettings')) || normalizeSettings({});
  const merged = normalizeSettings({ ...current, ...(updatedSettings || {}) });
  await db.settings.put(merged);
  return merged;
}

export const BACKUP_META_KEY = 'backupInfo';

export async function markBackupExported(exportedAt = new Date().toISOString()) {
  await db.meta.put({ key: BACKUP_META_KEY, lastBackupAt: exportedAt });
  return exportedAt;
}

/* -------------------------------------------------------------------------- */
/* Backup: export / import                                                    */
/* -------------------------------------------------------------------------- */

export async function exportDatabase() {
  const [lists, categories, items, templates, settingsRow] = await Promise.all([
    db.lists.orderBy('position').toArray(),
    db.categories.toArray(),
    db.items.toArray(),
    db.templates.toArray(),
    db.settings.get('userSettings'),
  ]);
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      lists,
      categories,
      items,
      templates,
      settings: {
        language: settingsRow?.language ?? DEFAULT_LANGUAGE,
        themeId: settingsRow?.themeId ?? DEFAULT_THEME_ID,
      },
    },
  };
}

function validateBackup(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('El archivo no es un backup válido.');
  if (payload.app !== BACKUP_APP_ID) throw new Error('El archivo no pertenece a Cuadernito.');
  if (!payload.data || typeof payload.data !== 'object') throw new Error('El backup no contiene datos.');
  const data = payload.data;
  for (const key of ['lists', 'categories', 'items', 'templates']) {
    if (data[key] !== undefined && !Array.isArray(data[key])) {
      throw new Error(`La sección "${key}" del backup es inválida.`);
    }
  }
  return {
    lists: data.lists || [],
    categories: data.categories || [],
    items: data.items || [],
    templates: data.templates || [],
    settings: data.settings || {},
  };
}

export async function importDatabase(payload) {
  const data = validateBackup(payload);

  // Basic sanitizing and default category consistency
  const categoryIds = new Set(data.categories.map((category) => category.id));
  const lists = data.lists.map((list, index) => {
    const listCategories = data.categories.filter((category) => category.listId === list.id);
    const systemCategory = listCategories.find((category) => category.isSystem);
    return {
      id: list.id || createId(),
      name: String(list.name ?? ''),
      createdAt: list.createdAt || new Date().toISOString(),
      templateId: list.templateId ?? null,
      defaultCategoryId: list.defaultCategoryId && categoryIds.has(list.defaultCategoryId)
        ? list.defaultCategoryId
        : systemCategory?.id ?? list.defaultCategoryId ?? null,
      originalCategories: Array.isArray(list.originalCategories) ? list.originalCategories : [],
      position: Number.isFinite(list.position) ? list.position : index,
    };
  });
  const categories = data.categories.map((category, index) => ({
    id: category.id || createId(),
    listId: category.listId,
    name: category.name ?? category.nameEn ?? '',
    nameEn: category.nameEn || category.name || '',
    colorId: String(category.colorId ?? '0'),
    isSystem: !!category.isSystem,
    position: Number.isFinite(category.position) ? category.position : index,
    createdAt: category.createdAt || new Date().toISOString(),
  }));
  const items = data.items.map((item) => ({
    id: item.id || createId(),
    listId: item.listId,
    categoryId: item.categoryId,
    name: String(item.name ?? ''),
    position: Number.isFinite(item.position) ? item.position : 0,
    checked: !!item.checked,
    note: item.note ?? '',
  }));
  const templates = data.templates.map((template) => ({
    id: template.id || createId(),
    name: template.name ?? '',
    nameEn: template.nameEn || template.name || '',
    description: template.description ?? '',
    descriptionEn: template.descriptionEn || template.description || '',
    icon: template.icon || 'list',
    categories: snapshotCategories(template.categories || []),
    createdAt: template.createdAt || new Date().toISOString(),
  }));

  await db.transaction('rw', db.lists, db.categories, db.items, db.templates, db.settings, async () => {
    await Promise.all([
      db.items.clear(),
      db.categories.clear(),
      db.lists.clear(),
      db.templates.clear(),
      db.settings.clear(),
    ]);
    if (lists.length) await db.lists.bulkAdd(lists);
    if (categories.length) await db.categories.bulkAdd(categories);
    if (items.length) await db.items.bulkAdd(items);
    if (templates.length) await db.templates.bulkAdd(templates);
    await db.settings.put(normalizeSettings(data.settings));
  });
}
