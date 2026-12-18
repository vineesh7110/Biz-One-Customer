// Ported from Bizpole-One-Client src/components/ui/DateInput.tsx (customer-site copy).
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";
/**
 * Callers style these fields as block inputs ("block w-full"), but the trigger
 * needs to be a flex row so the text and the icon sit side by side. Dropping the
 * display utility keeps every other class the page passed.
 */
const stripDisplay = (cls) => cls
    .split(/s+/)
    .filter((c) => c !== "block" && c !== "inline-block" && c !== "inline")
    .join(" ");
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];
/** "YYYY-MM-DD" for a local date — never toISOString(), which shifts the day. */
const toKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/**
 * Accepts what the app actually stores: "YYYY-MM-DD", a full ISO timestamp, or
 * a parseable display string. Returns null for anything unusable, so the field
 * shows its placeholder instead of "Invalid Date".
 */
const parse = (v) => {
    if (!v)
        return null;
    const s = String(v).trim();
    if (!s)
        return null;
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (iso) {
        const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
        return isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
const DateInput = ({ value, onChange, name = "", id, min, max, required, disabled, readOnly, placeholder = "dd/mm/yyyy", className = "", style, allowClear = true, showIcon = true, autoFocus, }) => {
    const selected = parse(value);
    const minDate = parse(min);
    const maxDate = parse(max);
    const [open, setOpen] = useState(false);
    // The month on screen. It follows the selected value, but the user can page
    // away from it without that counting as a change.
    const [view, setView] = useState(selected || new Date());
    const [pos, setPos] = useState(null);
    const triggerRef = useRef(null);
    const popRef = useRef(null);
    // Re-sync the visible month when the field opens or the value changes
    // underneath us (e.g. a form reset), so it never opens on a stale month.
    useEffect(() => {
        if (open)
            setView(selected || new Date());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, value]);
    // Place the popup against the trigger. Measured after layout so the decision
    // to flip upwards uses the real popup height rather than a guess.
    useLayoutEffect(() => {
        if (!open || !triggerRef.current)
            return;
        const place = () => {
            const r = triggerRef.current.getBoundingClientRect();
            const h = popRef.current?.offsetHeight || 340;
            const w = Math.max(r.width, 288);
            const openUp = r.bottom + h + 8 > window.innerHeight && r.top - h - 8 > 0;
            setPos({
                top: openUp ? r.top - h - 6 : r.bottom + 6,
                // Keep it on screen when the trigger sits near the right edge.
                left: Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - w - 8)),
                width: w,
            });
        };
        place();
        // Scrolling or resizing while open would otherwise leave the popup behind.
        window.addEventListener("scroll", place, true);
        window.addEventListener("resize", place);
        return () => {
            window.removeEventListener("scroll", place, true);
            window.removeEventListener("resize", place);
        };
    }, [open]);
    // Outside click + Escape. Escape is captured so a dialog wrapping this field
    // does not close instead of the calendar.
    useEffect(() => {
        if (!open)
            return;
        const onDown = (e) => {
            const t = e.target;
            if (popRef.current?.contains(t) || triggerRef.current?.contains(t))
                return;
            setOpen(false);
        };
        const onKey = (e) => {
            if (e.key === "Escape") {
                e.stopPropagation();
                setOpen(false);
                triggerRef.current?.focus();
            }
        };
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey, true);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey, true);
        };
    }, [open]);
    const emit = (v) => onChange?.({ target: { name, value: v } });
    const pick = (d) => {
        emit(toKey(d));
        setOpen(false);
    };
    const outOfRange = (d) => (!!minDate && d < minDate) || (!!maxDate && d > maxDate);
    // Always 6 weeks, so the popup height never jumps between months.
    const grid = (() => {
        const first = new Date(view.getFullYear(), view.getMonth(), 1);
        const start = new Date(first);
        start.setDate(first.getDate() - first.getDay());
        return Array.from({ length: 42 }, (_, i) => {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            return d;
        });
    })();
    const today = new Date();
    const isSame = (a, b) => !!b &&
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate();
    const display = selected
        ? `${String(selected.getDate()).padStart(2, "0")}/${String(selected.getMonth() + 1).padStart(2, "0")}/${selected.getFullYear()}`
        : "";
    const isDisabled = disabled || readOnly;
    return (<>
      <button type="button" ref={triggerRef} id={id} disabled={isDisabled} style={style} autoFocus={autoFocus} onClick={() => !isDisabled && setOpen((o) => !o)} 
    // The page's own className is kept, so spacing, borders and width stay
    // exactly as they were; only the inner layout belongs to this component.
    className={`${stripDisplay(className)} text-left flex items-center justify-between gap-2 ${isDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`} aria-haspopup="dialog" aria-expanded={open}>
        <span className={display ? "truncate" : "truncate text-gray-400 font-normal"}>
          {display || placeholder}
        </span>
        {showIcon && (<svg className="w-4 h-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/>
          </svg>)}
      </button>

      {/* Keeps native "required" validation working for the forms that rely on
            it, so an empty date still blocks submit exactly as before. Hidden with
            opacity/size rather than display:none — a display:none control makes the
            browser throw "not focusable" and abandon validation entirely. The name
            is deliberately omitted so it cannot collide with the real field. */}
      {required && (<input type="text" required tabIndex={-1} aria-hidden="true" value={value || ""} onChange={() => { }} style={{
                position: "absolute",
                width: 1,
                height: 1,
                opacity: 0,
                padding: 0,
                border: 0,
                pointerEvents: "none",
            }}/>)}

      {open && pos &&
            ReactDOM.createPortal(<div ref={popRef} role="dialog" aria-label="Choose date" style={{ position: "fixed", top: pos.top, left: pos.left, width: pos.width, zIndex: 10000 }} className="app-date-popup rounded-2xl bg-white shadow-xl ring-1 ring-black/5 p-3 select-none" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-1 pb-2">
              <button type="button" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="w-7 h-7 grid place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Previous month">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5"/>
                </svg>
              </button>
              <div className="text-sm font-semibold text-slate-800">
                {MONTHS[view.getMonth()]} {view.getFullYear()}
              </div>
              <button type="button" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} className="w-7 h-7 grid place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Next month">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5"/>
                </svg>
              </button>
            </div>

            <div className="grid grid-cols-7 mb-1">
              {WEEKDAYS.map((w) => (<div key={w} className="h-7 grid place-items-center text-[11px] font-semibold text-slate-400">
                  {w}
                </div>))}
            </div>

            <div className="grid grid-cols-7 gap-y-0.5">
              {grid.map((d, i) => {
                    const inMonth = d.getMonth() === view.getMonth();
                    const isSel = isSame(d, selected);
                    const isToday = isSame(d, today);
                    const blocked = outOfRange(d);
                    return (<button key={i} type="button" disabled={blocked} onClick={() => pick(d)} className={[
                            "h-9 w-full grid place-items-center rounded-xl text-[13px] transition-colors",
                            isSel
                                ? "bg-[#1E2746] text-white font-bold"
                                : blocked
                                    ? "text-slate-200 cursor-not-allowed"
                                    : inMonth
                                        ? "text-slate-700 hover:bg-slate-100"
                                        : "text-slate-300 hover:bg-slate-50",
                            !isSel && isToday ? "bg-slate-100 font-semibold" : "",
                        ].join(" ")}>
                    {d.getDate()}
                  </button>);
                })}
            </div>

            <div className="flex items-center justify-between pt-2 mt-1 border-t border-slate-100">
              {allowClear ? (<button type="button" onClick={() => {
                        emit("");
                        setOpen(false);
                    }} className="text-xs font-semibold text-slate-400 hover:text-slate-600 px-1">
                  Clear
                </button>) : (<span />)}
              <button type="button" onClick={() => {
                    const t = new Date();
                    if (!outOfRange(t))
                        pick(t);
                    else
                        setView(t);
                }} className="text-xs font-semibold text-[#1E2746] hover:underline px-1">
                Today
              </button>
            </div>
          </div>, document.body)}
    </>);
};
export default DateInput;
