// Ported from Bizpole-One-Client src/Layouts/SuperAdmin/pages/ServiceOg/components/ServiceFormlink.tsx (customer-site copy).
import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { getServiceFormFullMapping, submitServiceForm, uploadFileToServer, } from "./serviceFormLinkApi";
import { useServiceFormState } from "./useServiceFormState";
import { buildSubmitValues, formStatusSummary, hasEditableCell, isKeyEditable, mergeRepetitions, prefillValues, requiredErrors, safeFileUrl, } from "./serviceFormState";
import FieldStatusNote, { FormStatusBanner } from "./FieldStatusNote";
// import toast from "react-hot-toast";
import MobileFormStepper from "./MobileFormStepper";
import DateInput from "./DateInput";
import { buildFormChecklist, filterChecklistByConstitution, hasConstitution, selectFormForLink, } from "./serviceFormChecklist";
function ServiceFormlink({ formData = null, serviceId, setSidebarVisible, }) {
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const isCopyView = queryParams.get("copyView") === "1";
    useEffect(() => {
        if (isCopyView && setSidebarVisible) {
            setSidebarVisible(false);
        }
        return () => {
            if (setSidebarVisible)
                setSidebarVisible(true);
        };
    }, [isCopyView, setSidebarVisible]);
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < 640);
    useEffect(() => {
        const handler = () => setIsMobile(window.innerWidth < 640);
        window.addEventListener("resize", handler);
        return () => window.removeEventListener("resize", handler);
    }, []);
    const companyId = queryParams.get("companyId");
    const quoteId = queryParams.get("quoteId");
    const orderId = queryParams.get("orderId");
    // The service line the link was made for. Older links don't carry it; the
    // server then works it out when the order has only one line of the service.
    const serviceDetailId = queryParams.get("serviceDetailId");
    // These are in every generated link but were never read — the page always
    // rendered data[0], so every customer of a service saw the same first form
    // regardless of which one the link was created for.
    const linkFormId = queryParams.get("formId");
    const linkSubFormId = queryParams.get("subFormId");
    const [formValues, setFormValues] = useState({});
    const [errors, setErrors] = useState({});
    const [uploading, setUploading] = useState({});
    const [loadedFormData, setLoadedFormData] = useState(formData || null);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [sectionRepetitions, setSectionRepetitions] = useState({});
    // Why the customer is not seeing a form, when they are not.
    const [linkOutcome, setLinkOutcome] = useState(null);
    // The declaration below the form has to be ticked before it can be sent.
    const [consentAccepted, setConsentAccepted] = useState(false);
    let effectiveServiceId = serviceId;
    if (!effectiveServiceId) {
        const match = location.pathname.match(/serviceformlink\/(\d+)/);
        if (match)
            effectiveServiceId = match[1];
    }
    // Fetch form structure.
    //
    // The company's CONSTITUTION decides which of the service's forms apply; the
    // link's subFormId picks which of those to open. A link pointing at another
    // constitution's form is refused rather than silently swapped — see
    // selectFormForLink.
    useEffect(() => {
        if (!effectiveServiceId)
            return;
        setLoading(true);
        setLinkOutcome(null);
        getServiceFormFullMapping(effectiveServiceId, companyId || undefined)
            .then((res) => {
            const data = Array.isArray(res) ? res : (res?.data ?? []);
            const constitution = Array.isArray(res) ? null : (res?.constitution ?? null);
            const allEntries = buildFormChecklist(data);
            const { visible } = filterChecklistByConstitution(allEntries, constitution);
            const outcome = selectFormForLink(allEntries, visible, { formId: linkFormId, subFormId: linkSubFormId }, { hasConstitution: hasConstitution(constitution) });
            setLinkOutcome(outcome.status);
            if (outcome.status !== "ok") {
                setLoadedFormData(null);
                return;
            }
            // Render from the mapped sections the checklist already resolved, so
            // this page and the internal panel share one source of truth. The old
            // code matched sections by `item.Section === section.SectionName` off
            // data[0] and read IsMultiple from the section — SectionMaster has no
            // such column, so no section ever repeated here.
            const source = data.find((d) => String(d.SubFormId ?? d.SubFormID) === String(outcome.entry.subFormId)) || data[0];
            const transformedData = {
                ...source,
                Sections: outcome.entry.sectionObjects.map((section) => ({
                    SectionID: section.SectionID,
                    SubFormID: section.SubFormID,
                    SectionName: section.SectionName,
                    Fields: section.Fields,
                    IsMultiple: (section.IsMultiple === 1 ? 1 : 0),
                })),
            };
            const defaultReps = {};
            (transformedData.Sections || []).forEach((sec) => {
                if (sec.IsMultiple === 1)
                    defaultReps[sec.SectionID] = 1;
            });
            setLoadedFormData(transformedData);
            setSectionRepetitions(defaultReps);
        })
            .catch(() => setErrorMsg("Failed to load form data"))
            .finally(() => setLoading(false));
    }, [effectiveServiceId, companyId, linkFormId, linkSubFormId]);
    // What was already submitted for this service form. Saved answers prefill
    // the inputs; only rejected / never-filled ones stay editable.
    const saved = useServiceFormState({
        CompanyID: companyId,
        ServiceID: effectiveServiceId,
        ServiceDetailID: serviceDetailId,
        OrderID: orderId,
        FormID: loadedFormData?.FormId,
        SubFormID: loadedFormData?.SubFormId,
        enabled: !!loadedFormData,
    });
    useEffect(() => {
        if (!saved.loaded || !loadedFormData)
            return;
        setFormValues(prefillValues(saved.cells));
        setErrors({});
        setSectionRepetitions((prev) => mergeRepetitions(loadedFormData.Sections, saved.repetitions, prev));
    }, [saved.loaded, saved.cells, saved.repetitions, loadedFormData]);
    const [submitted, setSubmitted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    if (loading)
        return <div className="text-center py-8">Loading...</div>;
    if (errorMsg)
        return <div className="text-center text-red-600">{errorMsg}</div>;
    // This page is opened by CUSTOMERS, so a form that does not apply to their
    // company is never rendered and the wording never blames them or exposes
    // internals. Every one of these means someone at Bizpole needs to act.
    if (linkOutcome && linkOutcome !== "ok") {
        const message = linkOutcome === "wrong-constitution"
            ? "This link is for a different company type than yours."
            : linkOutcome === "no-constitution"
                ? "No constitution set for your company, so there is no form to show."
                : linkOutcome === "none-for-constitution"
                    ? "No form has been assigned for your company's constitution."
                    : linkOutcome === "ambiguous"
                        ? "We couldn't tell which form this link is for."
                        : "This form is no longer available.";
        return (<div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center bg-white border border-slate-200 rounded-2xl px-8 py-10">
          <p className="text-base font-semibold text-[#1e2746]">{message}</p>
          <p className="mt-2 text-sm text-slate-500">
            Please contact your Bizpole representative and we&rsquo;ll sort it out.
          </p>
        </div>
      </div>);
    }
    if (!loadedFormData)
        return null;
    // Anything left to fill in? Once every answer is locked for review or
    // verified, the form is read-only and Submit is hidden.
    const canEdit = !saved.hasSubmission ||
        hasEditableCell(loadedFormData.Sections, sectionRepetitions, saved.cellsByKey);
    // Submitted repetitions can't be removed.
    const repFloor = (sectionId) => Math.max(1, saved.repetitions[sectionId] || 0);
    const statusBanner = saved.hasSubmission ? (<FormStatusBanner summary={formStatusSummary(saved.cells)} editable={canEdit}/>) : null;
    // ── RENDER INPUT ──
    const renderInput = (field, suffix = "") => {
        const dynamicKey = `${suffix}${field.FieldID}`;
        const locked = !isKeyEditable(saved.cellsByKey, dynamicKey);
        const baseClasses = `w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all ${locked ? "bg-gray-100 cursor-not-allowed" : "bg-white"}`;
        if (locked && field.FieldType === "File") {
            return formValues[dynamicKey] ? (<a href={safeFileUrl(formValues[dynamicKey]) ?? undefined} target="_blank" className="text-xs text-blue-600 underline block" rel="noreferrer">
          View File
        </a>) : (<span className="text-xs text-gray-400">No file</span>);
        }
        const commonProps = {
            id: `field-${dynamicKey}`,
            disabled: locked,
            value: formValues[dynamicKey] || "",
            onChange: (e) => {
                setFormValues((prev) => ({ ...prev, [dynamicKey]: e.target.value }));
                if (errors[dynamicKey]) {
                    const updated = { ...errors };
                    delete updated[dynamicKey];
                    setErrors(updated);
                }
            },
            required: field.IsMandatory === 1,
        };
        switch (field.FieldType) {
            case "File":
                return (<div>
            <div style={{
                        display: "flex",
                        alignItems: "center",
                        border: "1px solid #d1d5db",
                        borderRadius: 6,
                        overflow: "hidden",
                        background: "#fff",
                        height: 38,
                    }}>
              <span style={{
                        flex: 1,
                        padding: "0 12px",
                        fontSize: 13,
                        color: formValues[dynamicKey] ? "#374151" : "#9ca3af",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                    }}>
                {formValues[dynamicKey]
                        ? "File uploaded"
                        : uploading[dynamicKey]
                            ? "Uploading..."
                            : "Choose file"}
              </span>
              <label style={{
                        padding: "0 14px",
                        background: "#f3f4f6",
                        borderLeft: "1px solid #d1d5db",
                        fontSize: 13,
                        color: "#374151",
                        cursor: "pointer",
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        whiteSpace: "nowrap",
                        fontWeight: 500,
                    }}>
                Browse
                <input type="file" id={`file-${dynamicKey}`} style={{ display: "none" }} onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                            setUploading((u) => ({ ...u, [dynamicKey]: true }));
                            try {
                                const url = await uploadFileToServer(file);
                                setFormValues((p) => ({ ...p, [dynamicKey]: url }));
                            }
                            catch (uploadErr) {
                                console.error("File upload failed", uploadErr);
                                setErrors((prev) => ({
                                    ...prev,
                                    [dynamicKey]: "File upload failed",
                                }));
                            }
                            finally {
                                setUploading((u) => ({ ...u, [dynamicKey]: false }));
                            }
                        }
                        if (errors[dynamicKey]) {
                            const updated = { ...errors };
                            delete updated[dynamicKey];
                            setErrors(updated);
                        }
                    }}/>
              </label>
            </div>
            {formValues[dynamicKey] && (<a href={safeFileUrl(formValues[dynamicKey]) ?? undefined} target="_blank" className="text-xs text-blue-600 underline mt-1 block" rel="noreferrer">
                View File
              </a>)}
          </div>);
            case "Email":
                return <input {...commonProps} type="email" className={baseClasses}/>;
            case "Number":
                return <input {...commonProps} type="number" className={baseClasses}/>;
            case "Date":
                return <DateInput {...commonProps} className={baseClasses}/>;
            default:
                return <input {...commonProps} type="text" className={baseClasses}/>;
        }
    };
    // ── VALIDATION ──
    // Mandatory checks on editable inputs only — locked answers are already saved.
    const validateForm = () => {
        const newErrors = requiredErrors(loadedFormData.Sections, sectionRepetitions, saved.cellsByKey, formValues);
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    // ── SUBMIT ──
    // First submit saves the form; after that only rejected / never-filled
    // answers are sent, and the server updates those rows in place.
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting)
            return;
        if (!validateForm()) {
            setErrorMsg("Please fill required fields.");
            return;
        }
        if (!consentAccepted) {
            setErrorMsg("Please accept the declaration before submitting.");
            return;
        }
        const values = buildSubmitValues(loadedFormData.Sections, sectionRepetitions, saved.cellsByKey, formValues);
        if (values.length === 0) {
            setErrorMsg("There is nothing left to submit on this form.");
            return;
        }
        setSubmitting(true);
        try {
            await submitServiceForm({
                CompanyID: Number(companyId) || 0,
                ServiceID: Number(effectiveServiceId) || 0,
                ServiceDetailID: Number(serviceDetailId) || null,
                QuoteID: Number(quoteId) || null,
                OrderID: Number(orderId) || null,
                FormID: loadedFormData.FormId,
                SubFormID: loadedFormData.SubFormId,
                FormBuilderId: loadedFormData.FormBuilderId || "",
                // Filled in by the customer, not a staff member (as on the CRM
                // copy when no staff session is open in the browser).
                submittedBy: 0,
                consentAccepted: true,
                values,
            });
            setErrorMsg("");
            setSubmitted(true);
        }
        catch (err) {
            setErrorMsg(err?.message || "Submit error");
        }
        finally {
            setSubmitting(false);
            // Pick up the new statuses (also refreshes after a 409 "locked" reply).
            saved.reload();
        }
    };
    // Reset goes back to the saved answers, not to an empty form.
    const resetForm = () => {
        setFormValues(prefillValues(saved.cells));
        setErrors({});
        setErrorMsg("");
    };
    // ─────────────────────────────────────────────
    // MOBILE STEPPER
    // ─────────────────────────────────────────────
    if (isMobile) {
        if (submitted) {
            return (<div style={{
                    minHeight: "100vh",
                    background: "#f3f4f6",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    padding: "40px 16px",
                    fontFamily: "'Segoe UI', Tahoma, sans-serif",
                    boxSizing: "border-box",
                }}>
          <div style={{
                    width: "100%",
                    maxWidth: 420,
                    background: "#fff",
                    borderRadius: 16,
                    boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    padding: "0 0 32px 0",
                }}>
            {/* Top wave */}
            <div style={{ lineHeight: 0, width: "100%" }}></div>
            <div style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    padding: "32px 24px 0 24px",
                    width: "100%",
                }}>
              <div style={{
                    background: "#dcfce7",
                    borderRadius: "50%",
                    width: 72,
                    height: 72,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 18,
                }}>
                <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19.9987 36.6663C29.2034 36.6663 36.6654 29.2044 36.6654 19.9997C36.6654 10.7949 29.2034 3.33301 19.9987 3.33301C10.794 3.33301 3.33203 10.7949 3.33203 19.9997C3.33203 29.2044 10.794 36.6663 19.9987 36.6663Z" stroke="#00A63E" strokeWidth="3.33333" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M15 20.0003L18.3333 23.3337L25 16.667" stroke="#00A63E" strokeWidth="3.33333" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h2 style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: "#1a1a1a",
                    margin: 0,
                    marginBottom: 8,
                    textAlign: "center",
                }}>
                Document Saved
              </h2>
              <p style={{ color: "grey" }}>
                Your document has been successfully saved.
              </p>
            </div>
          </div>
        </div>);
        }
        return (<div>
        <MobileFormStepper sections={loadedFormData.Sections} formName={loadedFormData.FormMaster.FormName ||
                String(loadedFormData.FormId) ||
                "Form"} subFormName={loadedFormData.SubFormMaster.SubFormName ||
                String(loadedFormData.SubFormId) ||
                ""} formValues={formValues} errors={errors} sectionRepetitions={sectionRepetitions} cellsByKey={saved.cellsByKey} canEdit={canEdit} submitting={submitting} statusBanner={statusBanner} repetitionFloor={repFloor} uploading={uploading} errorMsg={errorMsg} consentAccepted={consentAccepted} onConsentChange={(accepted) => {
                setConsentAccepted(accepted);
                if (accepted)
                    setErrorMsg("");
            }} onFieldChange={(key, value) => {
                setFormValues((prev) => ({ ...prev, [key]: value }));
                if (errors[key]) {
                    const updated = { ...errors };
                    delete updated[key];
                    setErrors(updated);
                }
            }} onFileUpload={async (key, file) => {
                setUploading((u) => ({ ...u, [key]: true }));
                try {
                    const url = await uploadFileToServer(file);
                    setFormValues((p) => ({ ...p, [key]: url }));
                }
                catch {
                    setErrors((prev) => ({ ...prev, [key]: "File upload failed" }));
                }
                finally {
                    setUploading((u) => ({ ...u, [key]: false }));
                }
            }} onRepetitionChange={(sectionId, value) => {
                setSectionRepetitions((prev) => ({
                    ...prev,
                    [sectionId]: value === "" ? value : Math.max(repFloor(sectionId), Number(value)),
                }));
            }} onReset={resetForm} onSubmit={() => {
                const syntheticEvent = { preventDefault: () => { } };
                handleSubmit(syntheticEvent);
            }}/>
      </div>);
    }
    // ─────────────────────────────────────────────
    // RENDER
    // ─────────────────────────────────────────────
    if (submitted) {
        return (<div style={{
                minHeight: "100vh",
                background: "#f3f4f6",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                padding: "40px 16px",
                fontFamily: "'Segoe UI', Tahoma, sans-serif",
                boxSizing: "border-box",
            }}>
        <div style={{
                width: "100%",
                maxWidth: 420,
                background: "#fff",
                borderRadius: 16,
                boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: "0 0 32px 0",
            }}>
          {/* Top wave */}
          <div style={{ lineHeight: 0, width: "100%" }}></div>
          <div style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: "32px 24px 0 24px",
                width: "100%",
            }}>
            <div style={{
                background: "#dcfce7",
                borderRadius: "50%",
                width: 72,
                height: 72,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 18,
            }}>
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19.9987 36.6663C29.2034 36.6663 36.6654 29.2044 36.6654 19.9997C36.6654 10.7949 29.2034 3.33301 19.9987 3.33301C10.794 3.33301 3.33203 10.7949 3.33203 19.9997C3.33203 29.2044 10.794 36.6663 19.9987 36.6663Z" stroke="#00A63E" stroke-width="3.33333" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M15 20.0003L18.3333 23.3337L25 16.667" stroke="#00A63E" stroke-width="3.33333" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
            <h2 style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#1a1a1a",
                margin: 0,
                marginBottom: 8,
                textAlign: "center",
            }}>
              Document Saved
            </h2>
            <p style={{ color: "grey" }}>
              Your document has been successfully saved.
            </p>
          </div>
          {/* Bottom wave */}
        </div>
      </div>);
    }
    return (<div style={{
            minHeight: "100vh",
            background: "#f3f4f6",
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
            padding: "0px 16px",
            fontFamily: "'Segoe UI', Tahoma, sans-serif",
            boxSizing: "border-box",
        }}>
      {/*
         * CARD: flex column so the body grows and the footer sticks to bottom.
         * overflow:hidden clips both SVG waves to the card's rounded corners.
         */}
      <div style={{
            width: "100%",
            maxWidth: 700,
            minHeight: "90vh",
            background: "#fff",
            borderRadius: 12,
            boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            isolation: "isolate",
        }}>
        {/* ── TOP WAVE ── exact provided SVG */}
        <div style={{ lineHeight: 0, flexShrink: 0 }}>
          <svg viewBox="0 10 941 57" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", width: "100%" }} preserveAspectRatio="none">
            <path d="M940.5 40.4344C783.588 22.0995 705.739 63.4745 470.493 46.0806C235.246 28.6867 157.397 70.0617 0.485011 51.7268L-0.000582604 11.2928L940.015 0.00040487L940.5 40.4344Z" fill="url(#topWaveGradient)"/>
            <defs>
              <linearGradient id="topWaveGradient" x1="0.277259" y1="34.4279" x2="940.293" y2="23.1387" gradientUnits="userSpaceOnUse">
                <stop stopColor="#F3C625"/>
                <stop offset="1" stopColor="#F0B100"/>
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* ── SCROLLABLE FORM BODY — grows to fill available space ── */}
        <form id="service-form" onSubmit={handleSubmit} style={{
            flex: 1 /* takes all space between top & bottom waves */,
            padding: "8px 36px 20px",
            boxSizing: "border-box",
            overflowY: "auto",
        }}>
          {/* Error message */}
          {errorMsg && (<div style={{
                color: "#dc2626",
                textAlign: "center",
                marginBottom: 12,
                fontSize: 13,
            }}>
              {errorMsg}
            </div>)}

          {/* ── HEADER: logo + title ── */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            marginBottom: 24,
        }}>
            <img src="https://bizpole1.blob.core.windows.net/bizpole-one/1764418392852-Frame 2.png" alt="Company Logo" style={{ width: 90, objectFit: "contain", flexShrink: 0 }}/>
            <div style={{ flex: 1, textAlign: "center" }}>
              <h1 style={{
            fontSize: 20,
            fontWeight: 700,
            color: "#1f2937",
            margin: "0 0 4px",
        }}>
                {loadedFormData?.FormMaster?.FormName ||
            loadedFormData?.FormId ||
            "Form"}
              </h1>
              <h2 style={{
            fontSize: 14,
            fontWeight: 700,
            color: "#1f2937",
            margin: 0,
        }}>
                {loadedFormData.SubFormMaster.SubFormName ||
            loadedFormData.SubFormId ||
            ""}
              </h2>
            </div>
          </div>

          {saved.loading && !saved.loaded && (<div style={{ fontSize: 13, color: "#6b7280", marginBottom: 12 }}>
              Loading your saved answers...
            </div>)}
          {statusBanner}

          {/* ── SECTIONS ── */}
          {loadedFormData.Sections.map((section) => {
            const repeat = sectionRepetitions[section.SectionID] || 1;
            return (<div key={section.SectionID} style={{ marginBottom: 20 }}>
                {/* Section header */}
                <div style={{ marginBottom: 14 }}>
                  <div style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#1f2937",
                    letterSpacing: "0.06em",
                    marginBottom: 6,
                    textTransform: "uppercase",
                }}>
                    {section.SectionName}
                  </div>
                  <div style={{ height: 1, background: "#e5e7eb" }}/>
                </div>

                {/* IsMultiple repetition control */}
                {section.IsMultiple === 1 && (<div style={{
                        display: "flex",
                        alignItems: "center",
                        marginBottom: 12,
                        gap: 10,
                    }}>
                    <label style={{
                        fontSize: 13,
                        fontWeight: 500,
                        color: "#374151",
                    }}>
                      How many {section.SectionName}?
                    </label>
                    <input type="number" min={repFloor(section.SectionID)} style={{
                        width: 72,
                        padding: "6px 10px",
                        border: "1px solid #d1d5db",
                        borderRadius: 6,
                        fontSize: 13,
                        color: "#374151",
                    }} value={sectionRepetitions[section.SectionID] ?? ""} onChange={(e) => {
                        const value = e.target.value;
                        if (value === "") {
                            setSectionRepetitions((prev) => ({
                                ...prev,
                                [section.SectionID]: "",
                            }));
                            return;
                        }
                        const num = Number(value);
                        const floor = repFloor(section.SectionID);
                        setSectionRepetitions((prev) => ({
                            ...prev,
                            [section.SectionID]: num < floor ? floor : num,
                        }));
                    }}/>
                  </div>)}

                {/* Repeated section instances */}
                {Array.from({ length: repeat }).map((_, index) => (<div key={`${section.SectionID}-${index}`} style={{ marginBottom: 12 }}>
                    {repeat > 1 && (<h3 style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: "#374151",
                            marginBottom: 10,
                        }}>
                        {section.SectionName} — #{index + 1}
                      </h3>)}
                    {/* Fields grid */}
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: "12px 16px",
                    }}>
                      {section.Fields.map((field) => {
                        const key = `${section.SectionID}-${index}-${field.FieldID}`;
                        return (<div key={field.FieldID}>
                            <label style={{
                                display: "block",
                                fontSize: 12,
                                fontWeight: 500,
                                color: "#374151",
                                marginBottom: 4,
                            }}>
                              {field.FieldName}
                              {field.IsMandatory === 1 && (<span style={{ color: "#dc2626" }}>*</span>)}
                            </label>
                            {renderInput(field, `${section.SectionID}-${index}-`)}
                            <FieldStatusNote cell={saved.cellsByKey[key]}/>
                            {errors[key] && (<span style={{
                                    fontSize: 11,
                                    color: "#dc2626",
                                    marginTop: 2,
                                    display: "block",
                                }}>
                                {errors[key]}
                              </span>)}
                          </div>);
                    })}
                    </div>
                  </div>))}
              </div>);
        })}
        </form>

        {/*
         * ── BOTTOM FOOTER (pinned to bottom of card) ──
         * Order from top to bottom:
         *   1. Declaration box
         *   2. Reset / Submit buttons
         *   3. Bottom yellow wave
         */}
        <div style={{ flexShrink: 0 }}>
          {canEdit && (<>
          {/* Declaration */}
          <div style={{
                borderLeft: "4px solid #F5C518",
                background: "#fffef5",
                margin: "0 36px 16px",
                padding: "10px 14px",
                borderRadius: "0 4px 4px 0",
            }}>
            <label style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                cursor: "pointer",
            }}>
              <input type="checkbox" checked={consentAccepted} onChange={(e) => {
                setConsentAccepted(e.target.checked);
                if (e.target.checked)
                    setErrorMsg("");
            }} style={{
                width: 15,
                height: 15,
                marginTop: 2,
                accentColor: "#F5C518",
                flexShrink: 0,
                cursor: "pointer",
            }}/>
              <span style={{
                fontSize: 12,
                color: "#4b5563",
                lineHeight: 1.65,
            }}>
                I hereby declare that all the information provided above is true
                and correct to the best of my knowledge. I understand that any
                false information may lead to rejection of my application or legal
                consequences.
              </span>
            </label>
          </div>

          {/* Reset / Submit buttons */}
          <div style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                padding: "0 36px 20px",
            }}>
            <button type="button" onClick={resetForm} style={{
                padding: "8px 24px",
                // border: "1.5px solid #9ca3af",
                borderRadius: 15,
                background: "#e5e7eb",
                fontSize: 13,
                fontWeight: 600,
                color: "#374151",
                cursor: "pointer",
            }}>
              Reset
            </button>
            <button form="service-form" type="submit" disabled={!consentAccepted || submitting} title={consentAccepted
                ? undefined
                : "Accept the declaration above to submit"} style={{
                padding: "8px 24px",
                border: "none",
                borderRadius: 15,
                background: consentAccepted ? "#F5C518" : "#e5e7eb",
                fontSize: 13,
                fontWeight: 700,
                color: consentAccepted ? "#1a1a1a" : "#9ca3af",
                cursor: consentAccepted ? "pointer" : "not-allowed",
                boxShadow: consentAccepted
                    ? "0 2px 8px rgba(245,197,24,0.4)"
                    : "none",
            }}>
              {submitting
                ? "Submitting..."
                : saved.hasSubmission
                    ? "Submit corrections"
                    : "Submit"}
            </button>
          </div>
          </>)}

          {/* ── BOTTOM WAVE ── exact provided SVG */}
          <div style={{ lineHeight: 0 }}>
            <svg viewBox="0 0 941 62" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", width: "100%" }} preserveAspectRatio="none">
              <path d="M1.18118 2.45179C157.181 36.0765 236.657 -23.621 470.952 11.5141C705.248 46.6493 784.723 -13.0483 940.724 20.5765L939.543 81.7844L0.000765295 63.6597L1.18118 2.45179Z" fill="#F9C835"/>
            </svg>
          </div>
        </div>
      </div>
    </div>);
}
export default ServiceFormlink;
