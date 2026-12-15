export const roundTo50 = (amount: number): number => {
  if (isNaN(amount) || !isFinite(amount)) return 0;
  return Math.floor(amount / 50) * 50;
};

export const formatCOP = (amount: number): string => {
  if (isNaN(amount) || amount === undefined || amount === null) return '$ 0';
  const rounded = roundTo50(amount);
  const formatted = rounded.toLocaleString('es-CO');
  return `$ ${formatted}`;
};

