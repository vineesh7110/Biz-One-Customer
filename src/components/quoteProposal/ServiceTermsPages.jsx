import { A4_PAGE_STYLE } from "./a4Page";
// eslint-disable-next-line react-refresh/only-export-components
export const DEFAULT_SERVICE_TERMS = {
    title: "Terms and Conditions.",
    intro: "These terms govern the services provided by Bizpole Technologies Private Limited. By accepting this proposal you agree to the clauses set out below.",
    clauses: [
        {
            page: 1,
            heading: "Service",
            paragraphs: [
                "Bizpole shall provide the services described in this proposal in accordance with applicable statutory requirements. Timelines indicated are estimates and depend on Government portal availability and the timely submission of documents by the client.",
            ],
        },
        {
            page: 1,
            heading: "Copyright and Ownership",
            items: [
                "All templates, checklists and documents prepared by Bizpole remain the intellectual property of Bizpole unless otherwise agreed in writing.",
                "The client retains ownership of all information and documents supplied by the client for the purpose of the engagement.",
                "Neither party may use the other's name, logo or marks without prior written consent, except as required for statutory filings.",
            ],
        },
        {
            page: 2,
            heading: "Governing Law and Dispute Resolution",
            items: [
                "These terms are governed by the laws of India and the courts at the registered office location shall have exclusive jurisdiction.",
                "The parties shall first attempt to resolve any dispute amicably before initiating any formal proceedings.",
            ],
        },
    ],
    closing: "Registrations are issued solely by the designated Government authorities. No assurance or guarantee regarding registration is given or implied. Fees once paid towards Government charges are non-refundable.",
    footerLabel: "Terms & Conditions",
    footerNextLabel: "Next page",
    footerEndLabel: "End of page",
};
const BIZPOLE_LOGO = "/image.png";
const LETTERS = "abcdefghijklmnopqrstuvwxyz";
const ClauseCard = ({ clause }) => (<div className="rounded-2xl border border-[#F5C518] px-7 py-6">
    <h3 className="flex items-center gap-2 text-[17px] font-bold text-[#1F2A44]">
      <span className="text-[#1F2A44]">&rarr;</span>
      {clause.heading}
    </h3>

    {clause.paragraphs?.map((p) => (<p key={p} className="mt-3 text-[10.5px] font-medium leading-relaxed text-[#1F2A44]">
        {p}
      </p>))}

    {clause.items && clause.items.length > 0 && (<ol className="mt-3 space-y-4">
        {clause.items.map((item, i) => (<li key={item} className="flex gap-2 text-[10.5px] font-medium leading-relaxed text-[#1F2A44]">
            <span className="shrink-0">{LETTERS[i]}.</span>
            <span>{item}</span>
          </li>))}
      </ol>)}
  </div>);
const PageFooter = ({ label, right, arrow, }) => (<div className="mt-auto flex items-center justify-between px-12 pb-9 pt-6 text-[11px] text-gray-500">
    <span>{label}</span>
    <span className="flex items-center gap-1">
      {right}
      {arrow && <span>&rarr;</span>}
    </span>
  </div>);
const ServiceTermsPages = ({ content = DEFAULT_SERVICE_TERMS, onPrint, onCancel, onSave, }) => {
    const c = content;
    const hasActions = Boolean(onPrint || onCancel || onSave);
    // Group clauses by sheet. Page numbers may have gaps; each non-empty page
    // becomes one sheet, in order, and the first sheet always exists for the title.
    const pageNumbers = Array.from(new Set(c.clauses.map((cl) => cl.page ?? 1))).sort((a, b) => a - b);
    const sheets = (pageNumbers.length ? pageNumbers : [1]).map((n) => c.clauses.filter((cl) => (cl.page ?? 1) === n));
    const sheet = "printSection mx-auto flex w-full flex-col bg-white shadow-sm print:shadow-none print:ring-0";
    return (<>
      {sheets.map((clauses, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === sheets.length - 1;
            return (<div key={idx} className={`${sheet} ${isFirst ? "" : "mt-8 print:mt-0"}`} style={A4_PAGE_STYLE}>
            <div className="flex flex-1 flex-col px-12 pt-10">
              <div className="flex justify-end">
                <img src={BIZPOLE_LOGO} alt="Bizpole" className="h-11 w-auto object-contain"/>
              </div>

              {isFirst && (<h1 className="mt-4 text-[34px] font-extrabold tracking-tight text-[#F5C518]">
                  {c.title}
                </h1>)}

              {isFirst && c.intro && (<p className="mt-5 text-justify text-[10.5px] leading-relaxed text-gray-500">
                  {c.intro}
                </p>)}

              {/* Clauses share the sheet height evenly */}
              <div className="mt-8 flex flex-1 flex-col justify-evenly gap-8">
                {clauses.map((clause) => (<ClauseCard key={clause.heading} clause={clause}/>))}

                {isLast && c.closing && (<div>
                    <div className="mx-auto h-[3px] w-28 bg-[#1F2A44]"/>
                    <p className="mt-8 text-justify text-[10.5px] font-medium leading-relaxed text-[#1F2A44]">
                      {c.closing}
                    </p>
                  </div>)}
              </div>
            </div>

            {isLast && hasActions && (<div className="print:hidden flex justify-end gap-3 px-12 pt-10">
                {onPrint && (<button onClick={onPrint} className="rounded-full border border-[#F5C518] bg-white px-6 py-1.5 text-[11px] font-medium text-[#1F2A44] transition-colors hover:bg-[#FEF9E9]">
                    Print
                  </button>)}
                {onCancel && (<button onClick={onCancel} className="rounded-full border border-[#F5C518] bg-white px-6 py-1.5 text-[11px] font-medium text-[#1F2A44] transition-colors hover:bg-[#FEF9E9]">
                    Cancel
                  </button>)}
                {onSave && (<button onClick={onSave} className="rounded-full bg-[#F5C518] px-8 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#E0B517]">
                    Save
                  </button>)}
              </div>)}

            <PageFooter label={c.footerLabel} right={isLast ? c.footerEndLabel : c.footerNextLabel} arrow={!isLast}/>
          </div>);
        })}
    </>);
};
export default ServiceTermsPages;
