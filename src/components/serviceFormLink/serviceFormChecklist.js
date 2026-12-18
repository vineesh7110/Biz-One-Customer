// Ported from Bizpole-One-Client src/Layouts/SuperAdmin/pages/ServiceOg/components/serviceFormChecklist.ts (customer-site copy).
/**
 * Turns the /getServiceFormFullMapping response into the document-collection
 * checklist shown on the Service Details page.
 *
 * The endpoint returns ONE ROW PER serviceformbuildermap ROW, and the Form
 * Setting step maps an (entity, sub-form, section) triple per row. A service
 * with three sections of one sub-form therefore came back as three rows — and
 * the checklist labelled every one of them with `FormMaster.FormName`, the
 * ENTITY ("Private Limited Company"), so the page showed the same name three
 * times. They were also functionally identical: InlineFormPanel resolves a row
 * by (FormId, SubFormId) alone and the server attaches every section of the
 * sub-form to every row, so all three buttons opened the same complete form.
 *
 * One checklist row per (FormId, SubFormId) — one actual form to fill — named
 * after the sub-form, with the entity as secondary text and the mapped sections
 * collected onto it.
 */
const isBlank = (v) => v === undefined || v === null || v === "";
/** serviceformbuildermap.IsMultiple is 1/0 from MySQL, boolean from the UI. */
export const isMappingMultiple = (value) => value === true || value === 1 || value === "1";
export const checklistRowKey = (formId, subFormId) => `f${formId ?? ""}-s${subFormId ?? ""}`;
export const buildFormChecklist = (data) => {
    if (!Array.isArray(data))
        return [];
    const byKey = new Map();
    for (const row of data) {
        if (!row)
            continue;
        const formId = row.FormId ?? row.FormID;
        const subFormId = row.SubFormId ?? row.SubFormID;
        const key = checklistRowKey(formId, subFormId);
        let entry = byKey.get(key);
        if (!entry) {
            // Prefer the sub-form name; fall back to the entity name only so the row
            // is never blank, and never to "Untitled" while any name is available.
            const subFormName = row.SubFormMaster?.SubFormName || row.SubFormName;
            const formName = row.FormMaster?.FormName || row.FormName;
            entry = {
                id: key,
                name: subFormName || formName || "Untitled Form",
                // Don't repeat the same string twice in the row.
                subtitle: subFormName && formName !== subFormName ? formName : undefined,
                formId: Number(formId),
                subFormId: Number(subFormId),
                sections: [],
                multipleSections: [],
                sectionObjects: [],
                mappingIds: [],
            };
            byKey.set(key, entry);
        }
        if (!isBlank(row.Id))
            entry.mappingIds.push(row.Id);
        const section = row.Section;
        if (!isBlank(section)) {
            const label = String(section);
            if (!entry.sections.includes(label))
                entry.sections.push(label);
            if (isMappingMultiple(row.IsMultiple) &&
                !entry.multipleSections.includes(label)) {
                entry.multipleSections.push(label);
            }
        }
        // The server attaches EVERY section of the sub-form to EVERY mapping row,
        // ignoring which one the mapping selected — so narrow each row to its own
        // section and union the results. IsMultiple comes from the mapping row,
        // because SectionMaster has no such column.
        const picked = selectMappedSections(row.Sections, isBlank(section) ? [] : [String(section)]);
        for (const sec of picked) {
            if (!sec)
                continue;
            const already = entry.sectionObjects.find((s) => String(s.SectionID) === String(sec.SectionID));
            if (already) {
                // A later mapping may flag the same section repeatable.
                if (isMappingMultiple(row.IsMultiple))
                    already.IsMultiple = 1;
                continue;
            }
            entry.sectionObjects.push({
                ...sec,
                Fields: Array.isArray(sec.Fields) ? sec.Fields : [],
                IsMultiple: isMappingMultiple(row.IsMultiple) ? 1 : 0,
            });
        }
    }
    return [...byKey.values()];
};
/**
 * Narrow a sub-form's full section list down to the ones this service mapped.
 *
 * The server hands back every section of the sub-form regardless of what the
 * mapping selected, so a service that asked for "KYC Details" alone still got
 * the whole form. `Section` is stored as the section NAME, but ids appear in
 * older rows, so both are matched.
 *
 * An empty or unmatchable selection returns every section — better to over-show
 * a form than to render an empty one.
 */
export const selectMappedSections = (allSections, mappedSections) => {
    if (!Array.isArray(allSections))
        return [];
    if (!Array.isArray(mappedSections) || mappedSections.length === 0) {
        return allSections;
    }
    const wanted = new Set(mappedSections.map((s) => String(s).trim().toLowerCase()));
    const picked = allSections.filter((sec) => wanted.has(String(sec?.SectionName ?? "").trim().toLowerCase()) ||
        wanted.has(String(sec?.SectionID ?? "").trim().toLowerCase()));
    return picked.length > 0 ? picked : allSections;
};
/**
 * Sections the mapping marked repeatable. SectionMaster carries no IsMultiple
 * column — the flag lives on serviceformbuildermap — so the inline panel's
 * `section.IsMultiple` check was reading undefined and no section ever
 * repeated.
 */
export const isSectionMultiple = (section, multipleSections) => {
    if (!Array.isArray(multipleSections) || multipleSections.length === 0) {
        return false;
    }
    const wanted = new Set(multipleSections.map((s) => String(s).trim().toLowerCase()));
    return (wanted.has(String(section?.SectionName ?? "").trim().toLowerCase()) ||
        wanted.has(String(section?.SectionID ?? "").trim().toLowerCase()));
};
/**
 * Narrow the checklist to the forms mapped for this company's constitution.
 *
 * A service maps its forms per entity type — `serviceformbuildermap.FormId` is
 * a `FormMaster.FormID`, and FormMaster IS the constitution list — so showing
 * every mapped form lets operations collect documents meant for a constitution
 * the customer is not.
 *
 * Nothing is shown unless a constitution positively selects it. Collecting
 * another constitution's documents is worse than collecting none, so the three
 * outcomes are told apart by what the COMPANY has, not by what resolved:
 *
 *  - `filtered` - a constitution that picked out its forms.
 *  - `none-for-constitution` - the company HAS a constitution, but this service
 *    maps no form for it. Includes a constitution that names something
 *    FormMaster has no row for: from here that is the same answer, and the fix
 *    is in the service's Form Setting either way.
 *  - `no-constitution` - the company has no constitution at all, so there is
 *    nothing to select forms by. Someone has to set it on the company first.
 *
 * Showing every form when the constitution was unreadable (the behaviour until
 * 2026-09) meant staff were offered documents for company types the customer
 * was not, with nothing on screen saying so.
 */
/**
 * Whether the company carries a constitution at all, however it is spelled.
 * Separate from whether it RESOLVED to a form: a value FormMaster has no row
 * for is still a constitution, and saying "no constitution" for one would send
 * someone to fix the company when the gap is in the form mapping.
 */
export const hasConstitution = (constitution) => Boolean(constitution?.formId ||
    (typeof constitution?.raw === "string" && constitution.raw.trim() !== ""));
export const filterChecklistByConstitution = (entries, constitution) => {
    const all = Array.isArray(entries) ? entries : [];
    const formId = constitution?.resolved ? constitution?.formId : null;
    if (formId === null || formId === undefined || formId === "") {
        // `raw` is the company's own constitution text. Present but unresolved
        // still counts as HAVING one - the company is not the thing that needs
        // fixing, the form mapping is.
        return {
            visible: [],
            hiddenCount: all.length,
            mode: hasConstitution(constitution) ? "none-for-constitution" : "no-constitution",
        };
    }
    const visible = all.filter((e) => Number(e.formId) === Number(formId));
    return {
        visible,
        hiddenCount: all.length - visible.length,
        // An empty checklist to begin with is not a missing mapping — only say
        // "none for this constitution" when forms existed and none matched.
        mode: visible.length === 0 && all.length > 0
            ? "none-for-constitution"
            : "filtered",
    };
};
/**
 * Pick the single form a shared customer link should open.
 *
 * Division of labour: the company's CONSTITUTION decides which forms are
 * eligible (`visible`), and the LINK's subFormId picks which of those to open.
 *
 * A link pointing at a form mapped for a different constitution is refused
 * rather than silently swapped for an eligible one. That combination means ops
 * generated the wrong link, and quietly showing a different form would hide the
 * mistake while the customer uploads documents for a company type they are not.
 *
 * A company with no constitution is refused before anything else: there is
 * nothing to choose a form by, and the customer should be told that rather
 * than shown whichever form the link happens to name.
 */
export const selectFormForLink = (allEntries, visibleEntries, requested, options) => {
    const all = Array.isArray(allEntries) ? allEntries : [];
    const visible = Array.isArray(visibleEntries) ? visibleEntries : [];
    // Only an explicit false blocks, so callers that do not pass it keep the
    // previous behaviour.
    if (options?.hasConstitution === false)
        return { status: "no-constitution" };
    if (all.length === 0)
        return { status: "not-found" };
    const wantsSubForm = requested?.subFormId !== undefined &&
        requested?.subFormId !== null &&
        String(requested.subFormId) !== "";
    // Nothing eligible: the service maps forms, but none for this constitution.
    // Checked before the link lookup so the customer gets the accurate message.
    if (visible.length === 0) {
        return wantsSubForm && !all.some((e) => matchesRequest(e, requested))
            ? { status: "not-found" }
            : { status: "none-for-constitution" };
    }
    if (wantsSubForm) {
        const eligible = visible.find((e) => matchesRequest(e, requested));
        if (eligible)
            return { status: "ok", entry: eligible };
        // It exists on this service, just not for this company's constitution.
        if (all.some((e) => matchesRequest(e, requested))) {
            return { status: "wrong-constitution" };
        }
        return { status: "not-found" };
    }
    // Older links carry no subFormId. One candidate is unambiguous; several are
    // not, and guessing would be the data[0] bug all over again.
    if (visible.length === 1)
        return { status: "ok", entry: visible[0] };
    return { status: "ambiguous" };
};
const matchesRequest = (entry, requested) => {
    if (String(entry.subFormId) !== String(requested?.subFormId))
        return false;
    // formId is optional in older links; only enforce it when supplied.
    if (requested?.formId !== undefined &&
        requested?.formId !== null &&
        String(requested.formId) !== "") {
        return String(entry.formId) === String(requested.formId);
    }
    return true;
};
