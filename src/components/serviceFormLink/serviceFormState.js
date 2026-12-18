// Ported from Bizpole-One-Client src/Layouts/SuperAdmin/pages/ServiceOg/components/serviceFormState.ts (customer-site copy).
/**
 * Client side of "submit a service form once, then only fix what was rejected".
 *
 * The server (POST /service-form-state) returns every saved answer of one
 * service form as a cell {SectionID, index, FieldID, value, status, editable,
 * remark}. These helpers turn that into what the two form screens need — the
 * CRM Document Collection panel and the customer link — so both apply the same
 * rules:
 *   - saved answers prefill the inputs;
 *   - a cell is editable only if it was never answered (or left blank) or the
 *     reviewer REJECTED it; pending and verified answers are read-only;
 *   - submit sends only the editable cells; the server re-checks the locks.
 *
 * Inputs are keyed `${SectionID}-${index}-${FieldID}`, index 0-based — the key
 * both screens already used for formValues.
 */
export const formCellKey = (sectionId, index, fieldId) => `${Number(sectionId)}-${Number(index)}-${Number(fieldId)}`;
/**
 * A File answer as a link target, or null. Values come back from a public
 * endpoint, so anything that isn't plain http(s) (e.g. `javascript:`) must
 * never reach an href.
 */
export const safeFileUrl = (u) => {
    if (!u)
        return null;
    try {
        const p = new URL(String(u));
        return p.protocol === "https:" || p.protocol === "http:" ? p.href : null;
    }
    catch {
        return null;
    }
};
export const indexCells = (cells = []) => {
    const out = {};
    for (const c of cells)
        out[formCellKey(c.SectionID, c.index, c.FieldID)] = c;
    return out;
};
/** Saved values, ready to drop into formValues. */
export const prefillValues = (cells = []) => {
    const out = {};
    for (const c of cells) {
        if (c.value !== null && c.value !== undefined && c.value !== "") {
            out[formCellKey(c.SectionID, c.index, c.FieldID)] = c.value;
        }
    }
    return out;
};
/** A cell with no saved answer is editable; a saved one only if the server says so. */
export const isKeyEditable = (cellsByKey, key) => cellsByKey[key] ? cellsByKey[key].editable : true;
/**
 * Repetition counts to show: at least what was saved (saved repetitions can't
 * be removed), at least 1 for a repeatable section, and never fewer than what
 * the user already chose.
 */
export const mergeRepetitions = (sections, saved = {}, current = {}) => {
    const out = {};
    for (const s of sections) {
        if (s.IsMultiple !== 1)
            continue;
        const cur = Number(current[s.SectionID]) || 1;
        out[s.SectionID] = Math.max(cur, Number(saved[s.SectionID]) || 0, 1);
    }
    return out;
};
const repeatOf = (s, reps) => s.IsMultiple === 1 ? Math.max(1, Number(reps[s.SectionID]) || 1) : 1;
/** Every input key on the form, in display order. */
export const allFormKeys = (sections, reps) => sections.flatMap((s) => Array.from({ length: repeatOf(s, reps) }).flatMap((_, index) => s.Fields.map((f) => ({ key: formCellKey(s.SectionID, index, f.FieldID), section: s, index, field: f }))));
/** True when at least one input on the form can still be filled in. */
export const hasEditableCell = (sections, reps, cellsByKey) => allFormKeys(sections, reps).some(({ key }) => isKeyEditable(cellsByKey, key));
/** Mandatory-field errors, checked on editable inputs only. */
export const requiredErrors = (sections, reps, cellsByKey, values) => {
    const errs = {};
    for (const { key, field } of allFormKeys(sections, reps)) {
        if (field.IsMandatory !== 1 || !isKeyEditable(cellsByKey, key))
            continue;
        const v = values[key];
        if (v === undefined || v === null || String(v).trim() === "") {
            errs[key] = "This field is required";
        }
    }
    return errs;
};
/** The `values` array POST /service-form-submit expects — editable cells only. */
export const buildSubmitValues = (sections, reps, cellsByKey, values) => allFormKeys(sections, reps)
    .filter(({ key }) => isKeyEditable(cellsByKey, key))
    .map(({ key, section, index, field }) => ({
    SectionID: section.SectionID,
    index,
    FieldID: field.FieldID,
    FieldKey: field.FieldName ?? null,
    FieldType: field.FieldType ?? null,
    Value: values[key] ?? "",
}));
/** One-line summary for the top of the form. */
export const formStatusSummary = (cells = []) => {
    const count = (s) => cells.filter((c) => c.status === s).length;
    return {
        rejected: count("rejected"),
        pending: count("pending"),
        verified: count("verified"),
    };
};
