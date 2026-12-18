// PORT of admin Bizpole-One-Client/src/utils/formatDate.ts — "02 Dec 2026".
const DATE_FORMAT = { day: "2-digit", month: "short", year: "numeric" };

export function formatDate(date) {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", DATE_FORMAT);
}
