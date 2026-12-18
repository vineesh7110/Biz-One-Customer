import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";
const A4_W_PT = 595.28;
const A4_H_PT = 841.89;
/**
 * Saves every proposal sheet (`.printSection`) inside `container` as one
 * full-width A4 PDF page each, in document order — the PDF looks exactly like
 * the sheets on screen. Elements marked `data-html2canvas-ignore` (action buttons etc.) are
 * left out.
 */
export async function downloadProposalPdf(container, fileName) {
    const sheets = Array.from(container.querySelectorAll(".printSection"));
    if (!sheets.length)
        throw new Error("No proposal pages to export.");
    let pdf = null;
    for (let i = 0; i < sheets.length; i++) {
        const canvas = await html2canvas(sheets[i], {
            scale: 2,
            useCORS: true,
            allowTaint: false,
            backgroundColor: "#ffffff",
            imageTimeout: 15000,
            // Render at desktop width so a download from a phone still gets the
            // full A4 layout, not the stacked mobile one.
            windowWidth: Math.max(window.innerWidth, 1280),
            // A proposal rendered off-screen just for export (see QuoteProposal)
            // is brought on-screen in html2canvas's cloned document only.
            onclone: (doc) => {
                doc.querySelectorAll(".printSection").forEach((el) => {
                    el.style.border = "0";
                });
                // Sheets shrunk to fit a phone screen (A4Fit) export at full size.
                doc.querySelectorAll("[data-a4-fit]").forEach((el) => {
                    el.style.zoom = "1";
                });
                // The main quotation sheet reflows on small screens; export it at A4.
                doc.querySelectorAll("[data-a4-responsive]").forEach((el) => {
                    el.style.width = "210mm";
                    el.style.minHeight = "297mm";
                });
                doc.querySelectorAll("[data-proposal-offscreen]").forEach((el) => {
                    el.style.position = "absolute";
                    el.style.left = "0";
                    el.style.top = "0";
                });
            },
        });
        // Every page spans the full A4 width. A sheet that grew taller than A4
        // gets a proportionally longer page instead of being shrunk (which
        // would leave blank side margins).
        const imageH = A4_W_PT * (canvas.height / canvas.width);
        const format = [A4_W_PT, Math.max(A4_H_PT, imageH)];
        if (i === 0) {
            pdf = new jsPDF({ orientation: "p", unit: "pt", format });
        }
        else {
            pdf.addPage(format, "p");
        }
        pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, A4_W_PT, imageH);
    }
    pdf.save(fileName);
}
