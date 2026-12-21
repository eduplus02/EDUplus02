export const isValidPhone = (phone) => {
  const cleaned = (phone || '').replace(/\D/g, '');
  return cleaned.length === 10 || cleaned.length === 11;
};

export const isValidAmount = (n) => {
  const num = Number(n);
  return Number.isFinite(num) && num > 0;
};

export const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '');

export const normalizePhone = (phone) => {
  const cleaned = (phone || '').replace(/\D/g, '');
  if (cleaned.length === 10) return `0${cleaned}`;
  return cleaned;
};
