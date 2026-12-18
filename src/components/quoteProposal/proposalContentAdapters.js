import { DEFAULT_SERVICE_REACH } from "./ServiceReachPage";
import { DEFAULT_TITLE_PAGE, } from "./TitlePage";
// Same footer the static sheets use, so every page of the proposal matches.
const PAGE_FOOTER = {
    footerLeft: "Project Proposal",
    footerRight: "Confidential Document",
};
const fmtRupee = (n) => `Rs. ${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
/** Issuing company block for the cover, from getQuoteById's `franchiseeDetails`. */
export function buildTitlePageCompany(fd) {
    const name = fd?.FranchiseeName || fd?.DisplayName;
    if (!name)
        return undefined;
    return {
        name,
        addressLines: [
            fd.AddressLine1,
            fd.AddressLine2,
            [fd.City, fd.State, fd.Country].filter(Boolean).join(", "),
            fd.Pincode,
        ].filter(Boolean),
        phone: fd.Phone || undefined,
        email: fd.Email || undefined,
        website: fd.Website || undefined,
        gstin: fd.GSTNumber || undefined,
        cin: fd.CIN || undefined,
        pan: fd.PAN || undefined,
    };
}
export function buildTitlePageContent(opts) {
    const { liveStats } = opts;
    return {
        ...DEFAULT_TITLE_PAGE,
        company: opts.company,
        quoteNumber: opts.quoteNumber,
        quoteDate: opts.quoteDate,
        stats: DEFAULT_TITLE_PAGE.stats?.map((stat) => {
            if (!liveStats)
                return stat;
            if (stat.icon === "users") {
                return { ...stat, value: `${liveStats.clientCompanies}+` };
            }
            if (stat.icon === "doc") {
                return { ...stat, value: `${liveStats.registrationsPerMonth}+` };
            }
            if (stat.icon === "team") {
                return { ...stat, value: `${liveStats.activeEmployees}+` };
            }
            return stat;
        }),
        highlights: DEFAULT_TITLE_PAGE.highlights?.map((highlight) => {
            if (!liveStats)
                return highlight;
            if (highlight.icon === "map") {
                return {
                    ...highlight,
                    value: `${liveStats.districtsServed}/${liveStats.totalDistrictsInIndia}`,
                };
            }
            if (highlight.icon === "scale") {
                return { ...highlight, value: `${liveStats.yearsOfFacilitation}+` };
            }
            return highlight;
        }),
    };
}
const FEATURE_ICON_CYCLE = ["doc", "building", "globe", "mail"];
/**
 * One Quote page per service. A service that appears on several quote lines
 * gets a single page: one Rate row per line and one combined total.
 */
/**
 * Reach page from the live stats: client companies, the states / districts
 * they're in, the top states and the active franchisee branches. No rating is
 * shown — the system holds no review data. Neutral defaults until loaded.
 */
export function buildServiceReachContent(liveStats) {
    if (!liveStats)
        return DEFAULT_SERVICE_REACH;
    const n = (v) => Number(v || 0).toLocaleString("en-IN");
    const states = liveStats.customerStates || 0;
    const districts = liveStats.customerDistricts || 0;
    const where = [
        states ? `${n(states)} states` : "",
        districts ? `${n(districts)} districts` : "",
    ].filter(Boolean).join(" and ");
    return {
        ...DEFAULT_SERVICE_REACH,
        reviewsHeadline: `${n(liveStats.clientCompanies)}+ Businesses Served`,
        reviewsSubline: where
            ? `Entrepreneurs across ${where.replace(" and ", " & ")} of India`
            : DEFAULT_SERVICE_REACH.reviewsSubline,
        ratingBadge: liveStats.yearsOfFacilitation
            ? `${liveStats.yearsOfFacilitation}+ Years of Facilitation`
            : undefined,
        mapBody: where
            ? `Bizpole has served ${n(liveStats.clientCompanies)}+ startups and small businesses across ${where} of India.`
            : DEFAULT_SERVICE_REACH.mapBody,
        topStatesTitle: liveStats.topStates?.length ? "Top States" : undefined,
        topStates: liveStats.topStates?.map((s) => ({ name: s.name, count: `${n(s.count)}` })),
        centers: liveStats.facilitationCenters?.length
            ? liveStats.facilitationCenters
            : DEFAULT_SERVICE_REACH.centers,
    };
}
/** DOM id of the main quotation sheet — the per-service pay CTA links to it. */
export const MAIN_QUOTATION_ID = "main-quotation";
/** "7034245554" → "+91 70342 45554"; anything else is shown as stored. */
const formatIndianPhone = (phone) => {
    if (!phone)
        return null;
    const digits = String(phone).replace(/\D/g, "");
    const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
    return local.length === 10
        ? `+91 ${local.slice(0, 5)} ${local.slice(5)}`
        : String(phone).trim();
};
export function buildServiceQuoteContent(lines, opts) {
    const rows = Array.isArray(lines) ? lines : [lines];
    const svc = rows[0] || {};
    const sum = (key) => rows.reduce((acc, r) => acc + Number(r[key] || 0), 0);
    const gstAmount = sum("GstAmount");
    const total = sum("Total");
    const advanceAmount = sum("AdvanceAmount");
    // Customer sees the rate (all fee buckets together) and the total — no
    // Govt / Vendor / Professional / GST breakdown.
    const lineRate = (r) => Number(r.GovtFee || 0) +
        Number(r.VendorFee || 0) +
        Number(r.ContractorFee || 0) +
        Number(r.ProfessionalFee || 0);
    const sameNames = rows.every((r) => r.ItemName === svc.ItemName);
    const feeRows = rows.map((r, i) => ({
        label: rows.length === 1 ? "Rate" : sameNames ? `Rate (${i + 1})` : r.ItemName || `Rate (${i + 1})`,
        amount: fmtRupee(lineRate(r)),
    }));
    const extras = opts?.extras;
    const rm = opts?.relationshipManager;
    return {
        eyebrow: "Project Proposal",
        title: svc.ItemName || "Service",
        subtitle: extras?.subtitle || undefined,
        sectionTitle: "Section A - Quote",
        sectionSubtitle: extras?.eligibilityNote || undefined,
        feeRows,
        totalLabel: "Total",
        totalNote: gstAmount > 0 ? "(Inclusive of all taxes)" : undefined,
        totalAmount: fmtRupee(total),
        payNote: advanceAmount > 0 ? "Click Below to Pay Advance & Get Started Now" : undefined,
        payAmountLine: advanceAmount > 0 ? `i.e. ${fmtRupee(advanceAmount)}` : undefined,
        // Points at the main quotation sheet, where the customer approves and pays.
        payUrl: advanceAmount > 0 ? `#${MAIN_QUOTATION_ID}` : undefined,
        payLabel: advanceAmount > 0 ? "View Quotation & Pay Advance" : undefined,
        relationshipManager: rm?.Name
            ? {
                name: rm.Name,
                title: "Business Relationship Manager",
                phone: formatIndianPhone(rm.Phone),
                email: rm.Email,
                supportHours: "Mon – Sat, 9:00 AM – 6:00 PM",
            }
            : undefined,
        freeSolutionsTitle: extras?.keyFeatures?.length ? "Key Features" : undefined,
        freeSolutions: extras?.keyFeatures?.map((label, i) => ({
            icon: FEATURE_ICON_CYCLE[i % FEATURE_ICON_CYCLE.length],
            label,
        })),
        getTitle: extras?.whatYouGet?.length ? "What You Get" : undefined,
        getItems: extras?.whatYouGet,
        noteTitle: extras?.importantNotes?.length ? "Important Note" : undefined,
        notes: extras?.importantNotes,
        ...PAGE_FOOTER,
    };
}
export function buildServiceDocumentsContent(extras, opts) {
    const documents = extras?.documents || [];
    const officeDocs = extras?.officeDocuments || [];
    // Written procedure steps, or the customer-visible task list as fallback
    // (resolved server-side in serviceMasterExtrasModel).
    const steps = extras?.steps || [];
    return {
        sectionTitle: "Section B - Documents Requirement List",
        personalTitle: "Documents Required",
        personalDocs: documents.map((doc) => ({ title: doc })),
        officeTitle: officeDocs.length ? "Office Address Documents List" : undefined,
        officeColumns: officeDocs.length
            ? [
                { heading: "Owned Property", caption: "If the property is owned by a Director or Shareholder" },
                { heading: "Rented Property", caption: "If the property is rented by a Director or Shareholder" },
            ]
            : undefined,
        officeDocs: officeDocs.length
            ? officeDocs.map((doc) => ({ title: doc.title, hint: doc.hint }))
            : undefined,
        stepsTitle: steps.length
            ? `Steps Involved${opts?.serviceName ? ` in ${opts.serviceName}` : ""}`
            : undefined,
        steps: steps.map((step) => ({
            title: step.title,
            points: [],
            duration: step.duration || undefined,
            durationIcon: step.duration ? "clock" : undefined,
        })),
        notesTitle: extras?.eligibility?.length ? "Eligibility Criteria" : undefined,
        notes: extras?.eligibility,
        ...PAGE_FOOTER,
    };
}
const BENEFIT_ICON_CYCLE = [
    "shield",
    "building",
    "infinity",
    "transfer",
    "wallet",
    "users",
    "growth",
    "bank",
    "badge",
];
export function buildServiceBenefitsContent(serviceName, extras) {
    const points = extras?.benefits || [];
    return {
        eyebrow: "Section C",
        title: "Benefits of",
        titleAccent: extras?.heading || serviceName,
        subtitle: extras?.description || undefined,
        benefits: points.map((point, i) => ({
            icon: BENEFIT_ICON_CYCLE[i % BENEFIT_ICON_CYCLE.length],
            title: point,
            description: "",
        })),
        ...PAGE_FOOTER,
    };
}
// Rough A4 text capacity (characters, incl. a per-clause allowance for the card
// chrome) used to spread clauses over sheets. The first sheet also carries the
// title and intro, so it holds less.
const TERMS_FIRST_SHEET_BUDGET = 2400;
const TERMS_SHEET_BUDGET = 3200;
const TERMS_CLAUSE_OVERHEAD = 260;
const LIST_MARKER = /^\s*(?:[-•*]|[a-z0-9]{1,2}[.)])\s+/i;
/**
 * TermsAndConditions.TermsAndCondition is rich text (Quill HTML) from the
 * Terms editors, or plain text. Flatten HTML to the plain-text shape below:
 * headings / bold-only lines start a clause, list items keep a marker.
 */
function termsToPlainText(terms) {
    if (!/<[a-z][\s\S]*>/i.test(terms) || typeof DOMParser === "undefined")
        return terms;
    const doc = new DOMParser().parseFromString(terms, "text/html");
    const out = [];
    doc.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li").forEach((el) => {
        const text = (el.textContent || "").replace(/\s+/g, " ").trim();
        if (!text)
            return;
        const tag = el.tagName.toLowerCase();
        const isHeading = /^h[1-6]$/.test(tag) ||
            (tag === "p" && el.children.length > 0 &&
                Array.from(el.childNodes).every((n) => n.nodeType !== Node.TEXT_NODE || !(n.textContent || "").trim()) &&
                Array.from(el.children).every((c) => ["STRONG", "B"].includes(c.tagName)));
        if (isHeading) {
            // Clause headings are written without numbering.
            out.push("", text.replace(/^\d+[.)]\s*/, ""));
        }
        else if (tag === "li") {
            out.push(`- ${text}`);
        }
        else {
            out.push(text);
        }
    });
    return out.join("\n").trim();
}
/**
 * Terms are free text (TermsAndConditions.TermsAndCondition). Blank lines
 * separate clauses; a short first line without a full stop is the clause
 * heading. Bulleted / lettered lines become list items, the rest paragraphs.
 */
function parseTermsClauses(terms) {
    const blocks = termsToPlainText(terms)
        .replace(/\r\n/g, "\n")
        .split(/\n\s*\n/)
        .map((b) => b.split("\n").map((l) => l.trim()).filter(Boolean))
        .filter((lines) => lines.length > 0);
    return blocks.map((lines, i) => {
        const first = lines[0];
        const isHeading = lines.length > 1 && first.length <= 80 && !/[.:;]$/.test(first);
        const heading = isHeading ? first : i === 0 ? "Terms" : `Clause ${i + 1}`;
        const body = isHeading ? lines.slice(1) : lines;
        const items = body.filter((l) => LIST_MARKER.test(l)).map((l) => l.replace(LIST_MARKER, ""));
        const paragraphs = body.filter((l) => !LIST_MARKER.test(l));
        return {
            heading,
            paragraphs: paragraphs.length ? paragraphs : undefined,
            items: items.length ? items : undefined,
        };
    });
}
/**
 * The first few T&C points (list items / sentences, headings skipped) for the
 * short summary shown under "I accept the Terms & Conditions".
 */
export function getTermsSummaryPoints(terms, max = 2) {
    if (!terms || !terms.trim())
        return [];
    const points = [];
    for (const clause of parseTermsClauses(terms)) {
        for (const text of [...(clause.items || []), ...(clause.paragraphs || [])]) {
            const clean = text.replace(LIST_MARKER, "").trim();
            if (clean)
                points.push(clean);
            if (points.length >= max)
                return points;
        }
    }
    return points;
}
export function buildServiceTermsContent(terms) {
    if (!terms || !terms.trim())
        return undefined;
    const clauses = parseTermsClauses(terms);
    let page = 1;
    let used = 0;
    for (const clause of clauses) {
        const size = TERMS_CLAUSE_OVERHEAD +
            clause.heading.length +
            [...(clause.paragraphs || []), ...(clause.items || [])].join(" ").length;
        const budget = page === 1 ? TERMS_FIRST_SHEET_BUDGET : TERMS_SHEET_BUDGET;
        if (used > 0 && used + size > budget) {
            page += 1;
            used = 0;
        }
        clause.page = page;
        used += size;
    }
    return {
        title: "Terms and Conditions.",
        clauses,
        footerLabel: "Terms & Conditions",
        footerNextLabel: "Next page",
        footerEndLabel: "End of page",
    };
}
