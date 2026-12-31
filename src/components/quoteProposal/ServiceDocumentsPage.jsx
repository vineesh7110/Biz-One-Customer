import { A4_PAGE_STYLE } from "./a4Page";
import { ClipboardCheck, Clock, Info } from "lucide-react";
const DURATION_ICONS = {
    clipboard: ClipboardCheck,
    clock: Clock,
};
// eslint-disable-next-line react-refresh/only-export-components
export const DEFAULT_SERVICE_DOCUMENTS = {
    sectionTitle: "Section B - Documents Requirement List",
    personalTitle: "I) Personal Documents List",
    personalDocs: [
        {
            title: "PAN Card (Mandatory)",
            hint: "PAN card is a must for all participants",
        },
        {
            title: "ID Proof (Any one)",
            hint: "Aadhaar Card / Voter ID / Passport / DL",
        },
        {
            title: "Address Proof (Any one)",
            hint: "Bank Statement / Mobile Bill / WIFI Bill (Not older than 30 days)",
        },
        {
            title: "Passport size photo",
            hint: "Scan copy should be clear and properly scanned",
        },
    ],
    officeTitle: "II) Office Address Documents List",
    officeColumns: [
        {
            heading: "Owned Property",
            caption: "If Property is Owned by Director or Shareholder, in their own name",
        },
        {
            heading: "Rented Property",
            caption: "If Property is Rented by Director or Shareholder",
        },
    ],
    officeDocs: [
        {
            title: "1. Address Proof (Utility Bill)",
            hint: "Electricity Bill / Mobile Bill / Gas Bill / WIFI Bill",
        },
        {
            title: "2. Ownership Proof",
            hint: "Sale deed of the Property or Rent Agreement",
        },
        {
            title: "3. NOC from Owner",
            hint: "Format will be given by Bizpole later",
            highlight: true,
        },
    ],
    stepsTitle: "Steps Involved in Company Registration",
    steps: [
        {
            title: "Starting Documentation",
            points: [
                "Discussion between Bizpole Team & Founders of the Company",
                "Checking document requirement and availability",
                "Initial 50% Payment by Founders",
                "Preparation and Sending of signing documents by Bizpole",
            ],
            duration: "Depends upon founders' response",
            durationIcon: "clipboard",
        },
        {
            title: "Preparation of Main Object & Name Search",
            points: [
                "Founders provide unique names for search",
                "Online search for availability of names",
                "Confirmation of draft main object and final name",
            ],
            duration: "5 Working Days",
            durationIcon: "clock",
        },
        {
            title: "Digital Signature (DSC)",
            points: ["Application for shareholders, directors & witness"],
        },
        {
            title: "Filing Incorporation",
            points: ["Payment of balance fees and DIN approval"],
        },
    ],
    notesTitle: "Important Notes",
    notes: [
        "All documents must be clearly scanned & must be in PDF. Avoid blurry documents.",
        "The Office Address bill should be in the name of the owner and clearly show address and pin code.",
        "If office address is rented, the Rent Agreement should be in the name of one of the Directors/Shareholders.",
        "All bill/statement document must be less than 30 days old.",
        "If the Company is incorporated by NRIs, at least One Director must be an Indian Resident.",
        "For NRIs & Foreign Citizens, Passport is a mandatory document instead of PAN card.",
    ],
    footerLeft: "Project Proposal",
    footerCenter: "03 / 04",
    footerRight: "Confidential Document",
};
const BIZPOLE_LOGO = "/image.png";
const ServiceDocumentsPage = ({ content = DEFAULT_SERVICE_DOCUMENTS, }) => {
    const c = content;
    const hasOfficeSection = Boolean(c.officeTitle || c.officeDocs?.length || c.officeColumns?.length);
    // The first two steps are full width with a duration cell; the rest pair up.
    const wideSteps = (c.steps || []).filter((s) => s.duration);
    const compactSteps = (c.steps || []).filter((s) => !s.duration);
    const stepNumber = (step) => (c.steps || []).indexOf(step) + 1;
    return (<div className="printSection mx-auto flex w-full flex-col bg-white shadow-sm print:shadow-none print:ring-0" style={A4_PAGE_STYLE}>
      {/* Yellow top band */}
      <div className="h-9 bg-[#F5C518]"/>

      <div className="flex flex-1 flex-col px-10 pt-8">
        {/* Logo */}
        <div className="flex justify-end">
          <img src={BIZPOLE_LOGO} alt="Bizpole" className="h-11 w-auto object-contain"/>
        </div>

        {/* Section heading */}
        <h2 className="mt-4 text-[19px] font-extrabold uppercase tracking-tight text-[#1F2A44]">
          {c.sectionTitle}
        </h2>
        <div className="mt-3 h-[2px] w-full bg-[#F5C518]"/>

        {/* Sections share the sheet height evenly */}
        <div className="flex flex-1 flex-col justify-evenly">
        {/* Two document cards */}
        <div className={`mt-6 grid gap-6 ${hasOfficeSection ? "grid-cols-2" : "grid-cols-1"}`}>
          {/* Personal documents */}
          <div className="border border-gray-200">
            <div className="bg-[#2B2B2B] py-2.5 text-center text-[10px] font-semibold uppercase tracking-wide text-white">
              {c.personalTitle}
            </div>
            <div className="px-5 py-2">
              {c.personalDocs.map((doc, i) => (<div key={doc.title} className={`flex items-start gap-4 py-3 ${i < c.personalDocs.length - 1
                ? "border-b border-gray-100"
                : ""}`}>
                  <span className="text-[17px] font-bold leading-none text-gray-300">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <div className="text-[11.5px] font-bold text-[#1F2A44]">
                      {doc.title}
                    </div>
                    {doc.hint && (<div className="mt-0.5 text-[9.5px] text-gray-500">
                        {doc.hint}
                      </div>)}
                  </div>
                </div>))}
            </div>
          </div>

          {/* Office address documents */}
          {hasOfficeSection && (<div className="border border-gray-200">
            <div className="bg-[#2B2B2B] py-2.5 text-center text-[10px] font-semibold uppercase tracking-wide text-white">
              {c.officeTitle}
            </div>
            <div className="px-5 py-4">
              {c.officeColumns && c.officeColumns.length > 0 && (<div className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-4">
                  {c.officeColumns.map((col) => (<div key={col.heading}>
                      <div className="text-[9px] font-bold uppercase tracking-wide text-[#D9A400]">
                        {col.heading}
                      </div>
                      {col.caption && (<div className="mt-1.5 text-[9.5px] leading-snug text-gray-600">
                          {col.caption}
                        </div>)}
                    </div>))}
                </div>)}

              <div className="mt-4 space-y-4">
                {(c.officeDocs || []).map((doc) => (<div key={doc.title} className={doc.highlight
                    ? "border-l-[3px] border-[#F5C518] bg-[#F2F4F6] px-3 py-2.5"
                    : ""}>
                    <div className="text-[11px] font-bold text-[#1F2A44]">
                      {doc.title}
                    </div>
                    {doc.hint && (<div className="mt-0.5 text-[9.5px] text-gray-500">
                        {doc.hint}
                      </div>)}
                  </div>))}
              </div>
            </div>
          </div>)}
        </div>

        {/* Steps */}
        {c.steps && c.steps.length > 0 && (<div>
            <h2 className="mt-10 text-[19px] font-extrabold uppercase tracking-tight text-[#1F2A44]">
              {c.stepsTitle}
            </h2>
            <div className="mt-3 h-[2px] w-full bg-[#F5C518]"/>

            <div className="mt-5 space-y-4">
              {wideSteps.map((step) => {
                const Icon = DURATION_ICONS[step.durationIcon || "clock"];
                return (<div key={step.title} className="flex items-stretch">
                    <div className="flex w-9 shrink-0 items-center justify-center bg-[#F5C518] text-[17px] font-bold text-[#1F2A44]">
                      {stepNumber(step)}
                    </div>
                    <div className="flex-1 bg-[#F7F9FC] px-5 py-4">
                      <div className="text-[13px] font-bold uppercase text-[#1F2A44]">
                        {step.title}
                      </div>
                      <ul className="mt-2 space-y-1">
                        {step.points.map((p) => (<li key={p} className="text-[10px] text-gray-600">
                            {p}
                          </li>))}
                      </ul>
                    </div>
                    <div className="flex w-40 shrink-0 flex-col items-center justify-center bg-[#E7E9EC] px-3 py-4 text-center">
                      <Icon className="h-5 w-5 text-[#1F2A44]" strokeWidth={1.8}/>
                      <div className="mt-2 text-[9px] font-bold text-[#1F2A44]">
                        {step.duration}
                      </div>
                    </div>
                  </div>);
            })}

              {compactSteps.length > 0 && (<div className="grid grid-cols-2 gap-4">
                  {compactSteps.map((step) => (<div key={step.title} className="flex items-stretch border border-gray-200">
                      <div className="flex w-9 shrink-0 items-center justify-center bg-[#F5C518] text-[17px] font-bold text-[#1F2A44]">
                        {stepNumber(step)}
                      </div>
                      <div className="flex-1 px-4 py-3">
                        <div className="text-[11px] font-bold uppercase text-[#1F2A44]">
                          {step.title}
                        </div>
                        <ul className="mt-1.5 space-y-1">
                          {step.points.map((p) => (<li key={p} className="text-[9.5px] text-gray-600">
                              {p}
                            </li>))}
                        </ul>
                      </div>
                    </div>))}
                </div>)}
            </div>
          </div>)}

        {/* Important notes */}
        {c.notes && c.notes.length > 0 && (<div className="mt-10 border-l-[3px] border-[#F5C518] bg-[#E7E9EC] px-6 py-5">
            <div className="flex items-center gap-1.5">
              <Info className="h-4 w-4 text-[#1F2A44]" strokeWidth={1.8}/>
              <span className="text-[12px] font-bold uppercase tracking-wide text-[#1F2A44]">
                {c.notesTitle}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2">
              {c.notes.map((note) => (<div key={note} className="text-[9.5px] leading-snug text-gray-700">
                  {note}
                </div>))}
            </div>
          </div>)}

        </div>

        {/* Footer */}
        <div className="mt-10 flex items-center justify-between border-t border-gray-100 py-4 text-[9px] font-bold uppercase tracking-[0.15em] text-gray-400">
          <span>{c.footerLeft}</span>
          <span className="rounded-full border border-gray-200 px-4 py-1 text-[#1F2A44]">
            {c.footerCenter}
          </span>
          <span>{c.footerRight}</span>
        </div>
      </div>

      <div className="bg-[#1C1C1C] py-2.5 text-center text-[9px] text-white">
        Copyright © All rights reserved - Bizpole.com
      </div>
    </div>);
};
export default ServiceDocumentsPage;
