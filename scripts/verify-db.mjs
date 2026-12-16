// Smoke test for the Dexie data layer (runs in Node with fake-indexeddb).
import 'fake-indexeddb/auto';

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, value),
  removeItem: (key) => store.delete(key),
};

const legacy = {
  lists: [
    {
      id: 1700000000001,
      name: 'Compra',
      createdDate: '10/05/2026, 10:30',
      templateId: 1,
      categories: [
        { id: 0, name: 'Sin categoría', nameEn: 'No category', colorId: '0' },
        { id: 2, name: 'Frutas', nameEn: 'Fruits', colorId: '2' },
      ],
      _originalCategories: [
        { id: 0, name: 'Sin categoría', nameEn: 'No category', colorId: '0' },
        { id: 2, name: 'Frutas', nameEn: 'Fruits', colorId: '2' },
      ],
      items: [
        { id: 100, name: 'Manzanas', categoryId: 2, position: 1, checked: false, note: '' },
        { id: 101, name: 'Peras', categoryId: 2, position: 0, checked: true, note: '' },
        { id: 102, name: 'Sin cat', categoryId: 0, checked: false, note: '' },
        { id: 103, name: 'Sin cat 2', categoryId: 0, checked: false, note: '' },
      ],
    },
    {
      id: 1700000000500,
      name: 'Viaje',
      createdDate: '11/05/2026, 11:00',
      templateId: 1700000000000,
      items: [{ id: 200, name: 'Pasaporte', checked: false }],
    },
  ],
  userSettings: { language: 'en', themeId: '2' },
  userTemplates: [
    {
      id: 1700000000000,
      name: 'Mi plantilla',
      categories: [{ id: 0, name: 'Sin categoría', colorId: '0' }, { id: 9, name: 'Extra', colorId: '1' }],
    },
  ],
};
localStorage.setItem('cuadernito-data04', JSON.stringify(legacy));

const dbModule = await import('../src/db/database.js');
const {
  db, initDatabase, createList, addItemToList, moveItem, moveItems, moveItemsFromCategory,
  editItemFromList, deleteListCategory, deleteItemFromList, exportDatabase, importDatabase,
  addListCategory, deleteList, snapshotCategories, moveCategory, hasTemplateCategoryChanges,
  deleteItemsFromList, setAllItemsChecked, deleteCheckedItems, addUserTemplate, updateUserTemplate,
  deleteUserTemplate, duplicateUserTemplate, restoreUndo, restoreItem, restoreItems, restoreCategory,
  restoreList, restoreTemplate, restoreMove, markBackupExported, BACKUP_META_KEY,
} = dbModule;

function assert(condition, message) {
  if (!condition) throw new Error(`ASSERT FAILED: ${message}`);
  console.log(`ok - ${message}`);
}

await initDatabase();
const lists = await db.lists.orderBy('position').toArray();
assert(lists.length === 2, 'two legacy lists migrated');
assert(lists[0].name === 'Viaje' && lists[1].name === 'Compra', 'lists keep newest-first order');
assert(lists[0].templateId !== 1700000000000 && typeof lists[0].templateId === 'string', 'legacy user template id remapped on list');
const templates = await db.templates.toArray();
assert(templates.length === 1 && templates[0].id === lists[0].templateId, 'user template migrated and linked');
const settings = await db.settings.get('userSettings');
assert(settings.language === 'en' && settings.themeId === '2', 'settings migrated');

const compra = lists[1];
const compraCats = await db.categories.where('listId').equals(compra.id).sortBy('position');
assert(compraCats.length === 2 && compraCats[0].isSystem && compraCats[1].name === 'Frutas', 'categories migrated with system default');
assert(compra.defaultCategoryId === compraCats[0].id, 'defaultCategoryId points to system category');
const frutas = compraCats[1];
const sinCat = compraCats[0];
let compraItems = await db.items.where('listId').equals(compra.id).toArray();
const frutasItems = compraItems.filter(i => i.categoryId === frutas.id).sort((a, b) => a.position - b.position);
assert(frutasItems.map(i => i.name).join(',') === 'Peras,Manzanas', 'items ordered by position');
const sinCatItems = compraItems.filter(i => i.categoryId === sinCat.id).sort((a, b) => a.position - b.position);
assert(sinCatItems.map(i => i.name).join(',') === 'Sin cat 2,Sin cat', 'legacy items without position ordered newest first');

// New list creation
const created = await createList({
  name: 'Nueva',
  templateId: null,
  categories: [{ name: 'Frutas', nameEn: 'Fruits', colorId: '2' }, { name: 'Sin categoría', id: 0, colorId: '0' }, { name: 'Otros', colorId: '4' }],
});
assert(created.categories.length === 3 && created.categories.filter(c => c.isSystem).length === 1, 'createList adds one default category and skips template system category');
const createdCats = created.categories;
await addItemToList(created.id, { name: 'A' });
await addItemToList(created.id, { name: 'B' });
await addItemToList(created.id, { name: 'C', categoryId: createdCats[1].id });
let createdItems = await db.items.where('listId').equals(created.id).toArray();
let defaultItems = createdItems.filter(i => i.categoryId === createdCats[0].id).sort((a, b) => a.position - b.position);
assert(defaultItems.map(i => i.name).join(',') === 'A,B', 'addItemToList appends to default category');
const itemA = defaultItems[0];
const itemB = defaultItems[1];
const itemC = createdItems.find(i => i.name === 'C');

// Reorder inside category
await moveItem(created.id, itemB.id, createdCats[0].id, 0);
createdItems = await db.items.where('listId').equals(created.id).toArray();
defaultItems = createdItems.filter(i => i.categoryId === createdCats[0].id).sort((a, b) => a.position - b.position);
assert(defaultItems.map(i => i.name).join(',') === 'B,A', 'moveItem reorders within category');

// Move across categories at index 0
const result = await moveItem(created.id, itemA.id, createdCats[1].id, 0);
assert(result.moved === true, 'moveItem reports cross-category move');
let cat1Items = createdItems = await db.items.where('listId').equals(created.id).toArray();
cat1Items = createdItems.filter(i => i.categoryId === createdCats[1].id).sort((a, b) => a.position - b.position);
assert(cat1Items.map(i => i.name).join(',') === 'A,C', 'moveItem inserts at requested index in target category');

// Move to empty category
await moveItem(created.id, itemA.id, createdCats[2].id, 0);
createdItems = await db.items.where('listId').equals(created.id).toArray();
const cat2Items = createdItems.filter(i => i.categoryId === createdCats[2].id);
assert(cat2Items.length === 1 && cat2Items[0].name === 'A', 'moveItem works into empty category');

// Edit item category appends to target
await editItemFromList(created.id, itemB.id, { categoryId: createdCats[1].id });
createdItems = await db.items.where('listId').equals(created.id).toArray();
cat1Items = createdItems.filter(i => i.categoryId === createdCats[1].id).sort((a, b) => a.position - b.position);
assert(cat1Items.map(i => i.name).join(',') === 'C,B', 'editItemFromList moves item to end of target category');

// Add category then move all items from category 1 to new category
const newCat = await addListCategory(created.id, { name: 'Nueva cat', colorId: '5' });
await moveItemsFromCategory(created.id, createdCats[1].id, newCat.id);
createdItems = await db.items.where('listId').equals(created.id).toArray();
const newCatItems = createdItems.filter(i => i.categoryId === newCat.id).sort((a, b) => a.position - b.position);
assert(newCatItems.map(i => i.name).join(',') === 'C,B', 'moveItemsFromCategory moves all items preserving order');

// Delete category moves items back to default
await deleteListCategory(created.id, newCat.id);
createdItems = await db.items.where('listId').equals(created.id).toArray();
assert(!(await db.categories.get(newCat.id)), 'deleteListCategory removes category');
const afterDeleteCat = createdItems.filter(i => i.categoryId === createdCats[0].id).sort((a, b) => a.position - b.position);
assert(afterDeleteCat.map(i => i.name).join(',') === 'C,B', 'deleteListCategory moves items to default category');

// Delete item reindexes
await deleteItemFromList(created.id, afterDeleteCat[0].id);
createdItems = await db.items.where('listId').equals(created.id).toArray();
const remaining = createdItems.filter(i => i.categoryId === createdCats[0].id).sort((a, b) => a.position - b.position);
assert(remaining.length === 1 && remaining[0].position === 0 && remaining[0].name === 'B', 'deleteItemFromList reindexes positions');

// Cannot delete system category
await deleteListCategory(created.id, createdCats[0].id);
assert(!!(await db.categories.get(createdCats[0].id)), 'system category cannot be deleted');

// Template snapshot helper
assert(snapshotCategories(createdCats).every(c => c.name && c.nameEn && typeof c.colorId === 'string'), 'snapshotCategories output shape');

// Export / import roundtrip
const backup = await exportDatabase();
const before = JSON.stringify(backup.data.lists);
await deleteList(created.id);
assert(!(await db.lists.get(created.id)), 'deleteList removes list');
assert((await db.items.where('listId').equals(created.id).count()) === 0, 'deleteList removes its items');
await importDatabase(backup);
assert(JSON.stringify((await exportDatabase()).data.lists) === before, 'export/import roundtrip restores lists');
await importDatabase(backup);
assert((await db.lists.count()) === 3, 'import clears previous data before restoring');

// Re-running init must not duplicate migrated data
await initDatabase();
assert((await db.lists.count()) === 3, 'initDatabase is idempotent');

// Invalid backup
let failed = false;
try { await importDatabase({ app: 'otra' }); } catch { failed = true; }
assert(failed, 'importDatabase rejects invalid backups');

// moveItems: move a selection from different categories into a target category
const dragList = await createList({
  name: 'Drag test',
  templateId: null,
  categories: [{ name: 'A', colorId: '1' }, { name: 'B', colorId: '2' }, { name: 'C', colorId: '3' }],
});
const [defaultCat, catA, catB, catC] = dragList.categories;
await addItemToList(dragList.id, { name: 'a1' });
await addItemToList(dragList.id, { name: 'a2' });
await addItemToList(dragList.id, { name: 'b1', categoryId: catB.id });
await addItemToList(dragList.id, { name: 'c1', categoryId: catC.id });
let dragItems = await db.items.where('listId').equals(dragList.id).toArray();
const byName = (name) => dragItems.find((item) => item.name === name);
const sel = [byName('a1').id, byName('b1').id, byName('c1').id];
const multiResult = await moveItems(dragList.id, sel, catB.id);
assert(multiResult.moved === true && multiResult.count === 3, 'moveItems reports moved count');
dragItems = await db.items.where('listId').equals(dragList.id).toArray();
const itemsIn = (categoryId) => dragItems.filter((i) => i.categoryId === categoryId).sort((a, b) => a.position - b.position).map((i) => i.name).join(',');
assert(itemsIn(catB.id) === 'a1,b1,c1', 'moveItems appends selected items in given order to target category');
assert(itemsIn(defaultCat.id) === 'a2' && itemsIn(catA.id) === '' && itemsIn(catC.id) === '', 'moveItems reindexes source categories and empties moved ones');
const remainingNames = dragItems.filter((i) => i.categoryId === defaultCat.id).map((i) => [i.name, i.position]);
assert(remainingNames.length === 1 && remainingNames[0][1] === 0, 'source category positions stay contiguous');
const sameCategoryResult = await moveItems(dragList.id, [byName('b1').id], catB.id);
assert(sameCategoryResult.moved === false && sameCategoryResult.count === 1, 'moveItems within same category does not report cross-category move');
dragItems = await db.items.where('listId').equals(dragList.id).toArray();
assert(itemsIn(catB.id) === 'a1,b1,c1', 'moveItems within same category leaves order untouched');

// moveCategory: reorder categories relative to a visible neighbour
let dragCats = await db.categories.where('listId').equals(dragList.id).sortBy('position');
assert(dragCats.map((c) => c.name).join(',') === 'Sin categoría,A,B,C', 'initial category order');
let catResult = await moveCategory(dragList.id, catC.id, { beforeCategoryId: catA.id });
assert(catResult.moved === true, 'moveCategory moves C before A');
dragCats = await db.categories.where('listId').equals(dragList.id).sortBy('position');
assert(dragCats.map((c) => c.name).join(',') === 'Sin categoría,C,A,B', 'category order persisted after moving before');
dragCats = await db.categories.where('listId').equals(dragList.id).sortBy('position');
assert(dragCats.every((c, i) => c.position === i), 'category positions are contiguous after reorder');
const noopResult = await moveCategory(dragList.id, catA.id, { beforeCategoryId: catB.id });
assert(noopResult.moved === false, 'moveCategory no-op when already in place');
await moveCategory(dragList.id, catC.id, { afterCategoryId: catB.id });
dragCats = await db.categories.where('listId').equals(dragList.id).sortBy('position');
assert(dragCats.map((c) => c.name).join(',') === 'Sin categoría,A,B,C', 'moveCategory moves C after B');

{
// Template category change detection ignores order and color, but detects create/rename/delete
const baseCats = [
  { id: 'c1', name: 'Sin categoría', nameEn: 'No category', colorId: '0', isSystem: true },
  { id: 'c2', name: 'Chino', nameEn: 'Chino', colorId: '1', isSystem: false },
  { id: 'c3', name: 'Supermercado', nameEn: 'Supermercado', colorId: '2', isSystem: false },
];
const baseSnapshot = snapshotCategories(baseCats);
assert(hasTemplateCategoryChanges(baseCats, baseSnapshot) === false, 'same categories have no template changes');
const reorderedCats = [baseCats[0], baseCats[2], baseCats[1]];
assert(hasTemplateCategoryChanges(reorderedCats, baseSnapshot) === false, 'reordering categories does not count as a template change');
const recoloredCats = baseCats.map((c) => (c.id === 'c2' ? { ...c, colorId: '5' } : c));
assert(hasTemplateCategoryChanges(recoloredCats, baseSnapshot) === false, 'changing a category color does not count as a template change');
const renamedCats = baseCats.map((c) => (c.id === 'c3' ? { ...c, name: 'Súper' } : c));
assert(hasTemplateCategoryChanges(renamedCats, baseSnapshot) === true, 'renaming a category counts as a template change');
const renamedEnCats = baseCats.map((c) => (c.id === 'c2' ? { ...c, nameEn: 'Chinese store' } : c));
assert(hasTemplateCategoryChanges(renamedEnCats, baseSnapshot) === true, 'renaming a category in English counts as a template change');
const createdCats = [...baseCats, { id: 'c4', name: 'Nueva', nameEn: 'Nueva', colorId: '3', isSystem: false }];
assert(hasTemplateCategoryChanges(createdCats, baseSnapshot) === true, 'creating a category counts as a template change');
const deletedCats = baseCats.filter((c) => c.id !== 'c2');
assert(hasTemplateCategoryChanges(deletedCats, baseSnapshot) === true, 'deleting a category counts as a template change');
// rename + reorder combined still reports the rename, and updating the baseline clears it
const mixedSnapshot = snapshotCategories(reorderedCats.map((c) => (c.id === 'c3' ? { ...c, name: 'Súper' } : c)));
assert(hasTemplateCategoryChanges(reorderedCats.map((c) => (c.id === 'c3' ? { ...c, name: 'Súper' } : c)), baseSnapshot) === true, 'rename after reorder still reports a template change');
assert(hasTemplateCategoryChanges(reorderedCats.map((c) => (c.id === 'c3' ? { ...c, name: 'Súper' } : c)), mixedSnapshot) === false, 'baseline snapshot clears change after template update');

}


{
// Undo: delete item / items / list / category and restore exact order
const undoList = await createList({
  name: 'Undo test',
  templateId: null,
  categories: [{ name: 'A', colorId: '1' }, { name: 'B', colorId: '2' }],
});
const [undoDefault, undoA, undoB] = undoList.categories;
await addItemToList(undoList.id, { name: 'one' });
await addItemToList(undoList.id, { name: 'two' });
await addItemToList(undoList.id, { name: 'three' });
await addItemToList(undoList.id, { name: 'b1', categoryId: undoB.id });
await addItemToList(undoList.id, { name: 'b2', categoryId: undoB.id });
let undoItems = await db.items.where('listId').equals(undoList.id).toArray();
const findUndo = (name) => undoItems.find((item) => item.name === name);
const namesIn = (categoryId) => undoItems
  .filter((item) => item.categoryId === categoryId)
  .sort((a, b) => a.position - b.position)
  .map((item) => item.name)
  .join(',');

const deletedOne = await deleteItemFromList(undoList.id, findUndo('two').id);
assert(!!deletedOne.undo && deletedOne.undo.type === 'restore-items', 'deleteItemFromList returns undo token');
assert(await restoreItem(deletedOne.undo), 'restoreItem wrapper restores deleted item');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(namesIn(undoDefault.id) === 'one,two,three', 'undo delete item restores original position and order');

const deletedMany = await deleteItemsFromList(undoList.id, [findUndo('one').id, findUndo('b1').id]);
assert(deletedMany.count === 2 && !!deletedMany.undo, 'deleteItemsFromList reports count and undo token');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(namesIn(undoDefault.id) === 'two,three' && namesIn(undoB.id) === 'b2', 'deleteItemsFromList reindexes affected categories');
assert(await restoreItems(deletedMany.undo), 'restoreItems wrapper restores selected items');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(namesIn(undoDefault.id) === 'one,two,three' && namesIn(undoB.id) === 'b1,b2', 'undo bulk delete restores categories and positions');

const movedMany = await moveItems(undoList.id, [findUndo('one').id, findUndo('b2').id], undoA.id);
assert(movedMany.moved && !!movedMany.undo, 'moveItems returns undo token');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(namesIn(undoA.id) === 'one,b2' && namesIn(undoDefault.id) === 'two,three' && namesIn(undoB.id) === 'b1', 'moveItems applies selection move');
assert(await restoreMove(movedMany.undo), 'restoreMove wrapper restores moved items');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(namesIn(undoDefault.id) === 'one,two,three' && namesIn(undoB.id) === 'b1,b2' && namesIn(undoA.id) === '', 'undo selection move restores categories and positions');

const movedSingle = await moveItem(undoList.id, findUndo('two').id, undoB.id, 1);
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(movedSingle.moved && !!movedSingle.undo && namesIn(undoB.id) === 'b1,two,b2', 'moveItem across categories reports move');
assert(await restoreUndo(movedSingle.undo), 'undo single item move');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(namesIn(undoDefault.id) === 'one,two,three' && namesIn(undoB.id) === 'b1,b2', 'undo single move restores original positions');

const reordered = await moveItem(undoList.id, findUndo('three').id, undoDefault.id, 0);
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(reordered.moved === false && !!reordered.undo && namesIn(undoDefault.id) === 'three,one,two', 'moveItem inside category returns undo token for reorder');
assert(await restoreMove(reordered.undo), 'undo reorder inside category');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(namesIn(undoDefault.id) === 'one,two,three', 'undo reorder restores original order');

const movedGroup = await moveItemsFromCategory(undoList.id, undoB.id, undoA.id);
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(movedGroup.moved && !!movedGroup.undo && namesIn(undoA.id) === 'b1,b2', 'moveItemsFromCategory returns undo token');
assert(await restoreMove(movedGroup.undo), 'undo move whole category');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(namesIn(undoB.id) === 'b1,b2' && namesIn(undoA.id) === '', 'undo group move restores category assignment');

const deletedCategory = await deleteListCategory(undoList.id, undoB.id);
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(!!deletedCategory.undo && namesIn(undoDefault.id) === 'one,two,three,b1,b2', 'delete category moves items to default');
assert(await restoreCategory(deletedCategory.undo), 'restoreCategory wrapper restores deleted category');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(!!(await db.categories.get(undoB.id)) && namesIn(undoB.id) === 'b1,b2', 'undo category delete restores items to restored category');
assert(namesIn(undoDefault.id) === 'one,two,three', 'undo category delete keeps default category items');

const deletedList = await deleteList(undoList.id);
assert(!!deletedList.undo && !(await db.lists.get(undoList.id)), 'deleteList returns undo token');
assert(await restoreList(deletedList.undo), 'restoreList wrapper restores list');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert((await db.lists.get(undoList.id)).name === 'Undo test' && namesIn(undoB.id) === 'b1,b2', 'undo list delete restores list, categories and items');

// Failed undo must not corrupt data
const staleItem = await deleteItemFromList(undoList.id, findUndo('two').id);
await deleteList(undoList.id);
assert((await restoreItem(staleItem.undo)) === false, 'undo fails when the list no longer exists');
assert((await db.items.get(findUndo('two').id)) === undefined, 'failed undo does not resurrect orphan items');
await restoreList(deletedList.undo);
const staleMove = await moveItem(undoList.id, findUndo('b1').id, undoA.id, 0);
await deleteListCategory(undoList.id, undoA.id);
const snapshotBeforeFailedUndo = JSON.stringify(await db.items.where('listId').equals(undoList.id).sortBy('id'));
assert((await restoreMove(staleMove.undo)) === false, 'undo move fails when an involved category disappeared');
const snapshotAfterFailedUndo = JSON.stringify(await db.items.where('listId').equals(undoList.id).sortBy('id'));
assert(snapshotBeforeFailedUndo === snapshotAfterFailedUndo, 'failed undo leaves items untouched');

// Checked helpers
await setAllItemsChecked(undoList.id, true);
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(undoItems.length > 0 && undoItems.every((item) => item.checked), 'setAllItemsChecked checks every item');
await setAllItemsChecked(undoList.id, false);
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(undoItems.every((item) => !item.checked), 'setAllItemsChecked unchecks every item');
await editItemFromList(undoList.id, findUndo('one').id, { checked: true });
await editItemFromList(undoList.id, findUndo('b1').id, { checked: true });
const deletedChecked = await deleteCheckedItems(undoList.id);
assert(deletedChecked.count === 2 && !!deletedChecked.undo, 'deleteCheckedItems returns count and undo token');
assert(!(await db.items.get(findUndo('one').id)) && !(await db.items.get(findUndo('b1').id)), 'deleteCheckedItems deletes checked items');
assert(await restoreItems(deletedChecked.undo), 'undo delete checked items');
undoItems = await db.items.where('listId').equals(undoList.id).toArray();
assert(namesIn(undoDefault.id) === 'one,two,three,b1' && namesIn(undoB.id) === 'b2', 'undo delete checked restores items and reindexes');
}

{
// Templates: delete clears list links, undo restores links, duplicate and edit
const template = await addUserTemplate({
  name: 'Mi plantilla',
  nameEn: 'My template',
  description: 'Desc',
  descriptionEn: 'Desc EN',
  icon: 'book',
  categories: [{ name: 'Cat 1', nameEn: 'Cat 1 EN', colorId: '2' }, { name: 'Cat 2', colorId: '3' }],
});
const linked = await createList({ name: 'Con plantilla', templateId: template.id, categories: [] });
const deletedTemplate = await deleteUserTemplate(template.id);
assert(!(await db.templates.get(template.id)), 'deleteUserTemplate removes template');
assert((await db.lists.get(linked.id)).templateId === null, 'deleteUserTemplate clears linked list templateId');
assert(!!deletedTemplate.undo && deletedTemplate.undo.type === 'restore-template', 'deleteUserTemplate returns undo token');
assert(await restoreTemplate(deletedTemplate.undo), 'undo template delete restores template');
assert(!!(await db.templates.get(template.id)), 'template restored');
assert((await db.lists.get(linked.id)).templateId === template.id, 'undo template delete restores linked list templateId');
const copy = await duplicateUserTemplate(template.id);
assert(copy && copy.name === 'Mi plantilla (copia)' && copy.nameEn === 'My template (copy)', 'duplicateUserTemplate adds copy suffix in both languages');
assert(JSON.stringify(copy.categories) === JSON.stringify(template.categories), 'duplicateUserTemplate copies categories');
await updateUserTemplate(template.id, { name: 'Renombrada', description: 'Nueva', icon: 'home' });
const updatedTemplate = await db.templates.get(template.id);
assert(updatedTemplate.name === 'Renombrada' && updatedTemplate.description === 'Nueva' && updatedTemplate.icon === 'home', 'updateUserTemplate edits name, description and icon');
assert(JSON.stringify(updatedTemplate.categories) === JSON.stringify(template.categories), 'updateUserTemplate without categories leaves them untouched');
}

{
// Backup metadata lives outside the backup payload and survives import
await importDatabase(await exportDatabase());
assert((await db.meta.get(BACKUP_META_KEY)) === undefined, 'backup metadata starts empty');
const backup = await exportDatabase();
assert(!('backupInfo' in backup) && !('meta' in backup.data), 'backup payload does not include backup metadata');
const exportedAt = await markBackupExported(backup.exportedAt);
const metaAfterExport = await db.meta.get(BACKUP_META_KEY);
assert(metaAfterExport.lastBackupAt === exportedAt && exportedAt === backup.exportedAt, 'markBackupExported persists lastBackupAt in meta');
await importDatabase(backup);
const metaAfterImport = await db.meta.get(BACKUP_META_KEY);
assert(metaAfterImport.lastBackupAt === exportedAt, 'importDatabase does not overwrite lastBackupAt');
}

console.log('ALL DB CHECKS PASSED');
