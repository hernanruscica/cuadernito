/**
 * Returns the summary stats used by the list header and the list cards.
 * Category count only includes categories that have at least one item.
 */
export const getListStats = (list) => {
  const items = Array.isArray(list?.items) ? list.items : [];
  const total = items.length;
  const done = items.filter((item) => item.checked).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const usedCategoryIds = new Set(
    items
      .map((item) => item.categoryId)
      .filter((categoryId) => categoryId !== undefined && categoryId !== null && categoryId !== ''),
  );

  return {
    total,
    done,
    percent,
    categories: usedCategoryIds.size,
    isComplete: total > 0 && done === total,
  };
};
