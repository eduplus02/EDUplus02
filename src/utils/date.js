export const todayISO = () => new Date().toISOString().slice(0, 10);

export const nowISOShort = () =>
  new Date().toISOString().slice(0, 16).replace('T', ' ');

export const formatTL = (n) => (Number(n) || 0).toLocaleString('tr-TR');

export const generateId = (prefix) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export const generateReceiptNo = (prefix) =>
  `${prefix}-2026-${Date.now().toString().slice(-4)}`;
