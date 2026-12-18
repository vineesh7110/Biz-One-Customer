/**
 * Every proposal sheet (cover, main quote, per-service pages, reach, terms)
 * renders at the same A4 size so the proposal reads — and prints — as a
 * uniform stack of pages. Sheets lay out as a flex column and spread their
 * sections over the full height instead of leaving a blank tail.
 */
export const A4_PAGE_STYLE = { width: "210mm", minHeight: "297mm" };
