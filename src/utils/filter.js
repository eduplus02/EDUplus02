export const matchesBranch = (itemBranch, branchFilter) =>
  branchFilter === 'ALL' || itemBranch === branchFilter;

export const matchesSearch = (values, query) => {
  const q = (query || '').trim().toLowerCase();
  if (!q) return true;
  return values.filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
};

export const filterCollection = (list, branchFilter, query, searchFields) =>
  (list || []).filter((item) => {
    if (!matchesBranch(item.branch, branchFilter)) return false;
    const values = searchFields.map((field) => {
      const parts = field.split('.');
      return parts.reduce((acc, key) => acc?.[key], item);
    });
    return matchesSearch(values, query);
  });
