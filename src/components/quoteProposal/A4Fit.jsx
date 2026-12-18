import React, { useLayoutEffect, useRef, useState } from "react";
/** 210mm in CSS px (96 dpi) — the width every A4 proposal sheet renders at. */
const A4_WIDTH_PX = (210 * 96) / 25.4;
/**
 * Shrinks fixed-width A4 sheets to fit a narrower screen (phones), keeping
 * their print layout intact. Full size wherever A4 fits, and always in print;
 * the PDF export resets the zoom via `data-a4-fit` (see downloadProposalPdf).
 */
const A4Fit = ({ className = "", children, }) => {
    const outerRef = useRef(null);
    const [zoom, setZoom] = useState(1);
    useLayoutEffect(() => {
        const el = outerRef.current;
        if (!el)
            return;
        const update = () => setZoom(Math.min(1, el.clientWidth / A4_WIDTH_PX));
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return (<div ref={outerRef} className={`w-full ${className}`}>
      <div data-a4-fit className="mx-auto w-fit [zoom:var(--a4-zoom)] print:[zoom:1]" style={{ "--a4-zoom": zoom }}>
        {children}
      </div>
    </div>);
};
export default A4Fit;
