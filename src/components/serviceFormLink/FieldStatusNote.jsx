// Ported from Bizpole-One-Client src/Layouts/SuperAdmin/pages/ServiceOg/components/FieldStatusNote.tsx (customer-site copy).
// Inline styles: rendered both inside the Tailwind CRM panel and on the
// customer link page, which is styled inline.
const STYLES = {
    pending: { label: "Submitted · awaiting review", color: "#4b5563", bg: "#f3f4f6" },
    verified: { label: "Verified", color: "#15803d", bg: "#dcfce7" },
    rejected: { label: "Rejected · please correct", color: "#b91c1c", bg: "#fee2e2" },
};
/** The review status of one saved answer, and the reviewer's remark if rejected. */
export default function FieldStatusNote({ cell }) {
    if (!cell || !STYLES[cell.status])
        return null;
    const s = STYLES[cell.status];
    return (<div style={{ marginTop: 4 }}>
      <span style={{
            display: "inline-block",
            fontSize: 11,
            fontWeight: 600,
            color: s.color,
            background: s.bg,
            borderRadius: 999,
            padding: "1px 8px",
        }}>
        {s.label}
      </span>
      {cell.status === "rejected" && cell.remark && (<span style={{ display: "block", fontSize: 11, color: "#b91c1c", marginTop: 2 }}>
          Reason: {cell.remark}
        </span>)}
    </div>);
}
/** Banner for the top of a form that already has a submission. */
export function FormStatusBanner({ summary, editable, }) {
    const { rejected, pending, verified } = summary;
    let text;
    let color = "#374151";
    let bg = "#f3f4f6";
    if (rejected > 0) {
        text = `${rejected} answer${rejected > 1 ? "s were" : " was"} rejected. Correct ${rejected > 1 ? "them" : "it"} and submit again — everything else is locked.`;
        color = "#b91c1c";
        bg = "#fef2f2";
    }
    else if (!editable && pending === 0 && verified > 0) {
        text = "All answers have been verified.";
        color = "#15803d";
        bg = "#f0fdf4";
    }
    else if (!editable) {
        text = "This form has been submitted and is awaiting review.";
    }
    else {
        text = "Submitted answers are locked while they are reviewed. You can fill in the remaining fields.";
    }
    return (<div style={{
            fontSize: 13,
            color,
            background: bg,
            borderRadius: 8,
            padding: "8px 12px",
            marginBottom: 12,
        }}>
      {text}
    </div>);
}
