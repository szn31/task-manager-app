// Due dates are stored as UTC midnight, so format in UTC to avoid off-by-one days.
export const formatDueDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

export const toInputDate = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const isOverdue = (iso) => Boolean(iso) && toInputDate(iso) < todayLocal();
