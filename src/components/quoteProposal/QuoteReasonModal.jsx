import React, { useEffect, useRef } from "react";
// Centered, brand-styled prompt for the customer's decline / modification
// reason on the public quote link.
const QuoteReasonModal = ({ open, title, subtitle, placeholder, value, onChange, onSubmit, onCancel, submitting = false, submitLabel = "Submit", }) => {
    const textareaRef = useRef(null);
    useEffect(() => {
        if (!open)
            return;
        textareaRef.current?.focus();
        const onKey = (e) => {
            if (e.key === "Escape")
                onCancel();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onCancel]);
    if (!open)
        return null;
    return (<div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4 print:hidden" onClick={onCancel}>
      <div role="dialog" aria-modal="true" aria-labelledby="quote-reason-title" className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 id="quote-reason-title" className="text-lg font-semibold text-gray-900">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="ml-4 rounded-lg p-1 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            &times;
          </button>
        </div>

        <div className="px-6 py-5">
          <textarea ref={textareaRef} rows={4} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full resize-none rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-[#F3C625] focus:ring-2 focus:ring-[#F3C625]/40"/>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4">
          <button type="button" onClick={onCancel} className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100">
            Cancel
          </button>
          <button type="button" onClick={onSubmit} disabled={submitting} className="rounded-xl px-5 py-2 text-sm font-semibold text-black shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60" style={{ backgroundColor: "#F3C625" }}>
            {submitting ? "Submitting..." : submitLabel}
          </button>
        </div>
      </div>
    </div>);
};
export default QuoteReasonModal;
