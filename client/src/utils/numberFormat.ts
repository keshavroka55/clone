export const formatNepaliNumber = (
  value: number | string,
  options?: Intl.NumberFormatOptions
) => {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return '0';
  return parsed.toLocaleString('en-IN', options);
};
