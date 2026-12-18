// Ported from Bizpole-One-Client src/Layouts/SuperAdmin/pages/ServiceOg/components/MobileFormStepper.tsx (customer-site copy).
import { useState } from "react";
// import { uploadFileToServer } from "../../../../../api/Taskallocation/uploadFileToServer";
import React from "react";
import DateInput from "./DateInput";
import FieldStatusNote from "./FieldStatusNote";
import { isKeyEditable, safeFileUrl } from "./serviceFormState";
// ── shared wave SVGs ──────────────────────────────────────────────────────────
const TopWave = () => (<div style={{ lineHeight: 0, flexShrink: 0 }}>
    <svg width="100%" viewBox="0 0 375 54" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", width: "100%" }} preserveAspectRatio="none">
      <g clipPath="url(#clip0_top)">
        <rect width="375" height="63.9838" fill="url(#paint0_top)"/>
        <g clipPath="url(#clip1_top)">
          <path d="M0 43.9877C62.5 51.9861 93.75 35.9892 187.5 43.9877C281.25 51.9861 312.5 35.9892 375 43.9877V63.9837H0V43.9877Z" fill="white"/>
        </g>
      </g>
      <defs>
        <linearGradient id="paint0_top" x1="0" y1="31.9919" x2="375" y2="31.9919" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F3C625"/>
          <stop offset="1" stopColor="#F0B100"/>
        </linearGradient>
        <clipPath id="clip0_top">
          <rect width="375" height="63.9838" fill="white"/>
        </clipPath>
        <clipPath id="clip1_top">
          <rect width="375" height="39.9922" fill="white" transform="translate(0 23.9912)"/>
        </clipPath>
      </defs>
    </svg>
  </div>);
const BottomWave = () => (<div style={{ lineHeight: 0, flexShrink: 0 }}>
    <svg width="100%" viewBox="0 0 375 60" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", width: "100%" }} preserveAspectRatio="none">
      <defs>
        <linearGradient id="paint0_bottom" x1="0" y1="23.9916" x2="375" y2="23.9916" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F3C625"/>
          <stop offset="1" stopColor="#F0B100"/>
        </linearGradient>
      </defs>

      {/* Yellow background rectangle filling entire SVG */}
      <rect width="375" height="60" fill="url(#paint0_bottom)"/>

      {/* White wave curve at the TOP of the SVG */}
      <path d="M0 19.9961C62.5 11.9977 93.75 27.9945 187.5 19.9961C281.25 11.9977 312.5 27.9945 375 19.9961V0H0V19.9961Z" fill="white"/>
    </svg>
  </div>);
// ── file input ────────────────────────────────────────────────────────────────
function FileInputMobile({ dynamicKey, formValues, uploading, onFileUpload, errors, }) {
    return (<div>
      <div style={{
            display: "flex",
            alignItems: "center",
            border: `1px solid ${errors[dynamicKey] ? "#dc2626" : "#d1d5db"}`,
            borderRadius: 8,
            overflow: "hidden",
            background: "#fff",
            height: 40,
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
            fontWeight: 500,
        }}>
          Browse
          <input type="file" style={{ display: "none" }} onChange={(e) => {
            const file = e.target.files?.[0];
            if (file)
                onFileUpload(dynamicKey, file);
        }}/>
        </label>
      </div>
      {formValues[dynamicKey] && (<a href={safeFileUrl(formValues[dynamicKey]) ?? undefined} target="_blank" rel="noreferrer" style={{
                fontSize: 11,
                color: "#2563eb",
                textDecoration: "underline",
                marginTop: 2,
                display: "block",
            }}>
          View File
        </a>)}
    </div>);
}
// ── main component ────────────────────────────────────────────────────────────
export default function MobileFormStepper({ sections, formName, subFormName, formValues, errors, sectionRepetitions, uploading, onFieldChange, onFileUpload, onRepetitionChange, onReset, onSubmit, consentAccepted, onConsentChange, errorMsg, cellsByKey = {}, canEdit = true, submitting = false, statusBanner = null, repetitionFloor = () => 1, }) {
    const [currentStep, setCurrentStep] = useState(0);
    // Removed field pagination
    const totalSteps = sections.length;
    const section = sections[currentStep];
    const repeat = sectionRepetitions[section.SectionID] || 1;
    const isLastStep = currentStep === totalSteps - 1;
    const baseInput = {
        width: "100%",
        height: 40,
        padding: "0 12px",
        // border: "1px solid #d1d5db",
        borderRadius: 8,
        fontSize: 13,
        color: "#374151",
        background: "#fff",
        outline: "none",
        boxSizing: "border-box",
    };
    const renderField = (field, index) => {
        const key = `${section.SectionID}-${index}-${field.FieldID}`;
        const hasError = !!errors[key];
        const locked = !isKeyEditable(cellsByKey, key);
        const commonProps = {
            value: formValues[key] || "",
            disabled: locked,
            onChange: (e) => onFieldChange(key, e.target.value),
            style: {
                ...baseInput,
                border: `1px solid ${hasError ? "#dc2626" : "#d1d5db"}`,
                ...(locked ? { background: "#f3f4f6", cursor: "not-allowed" } : {}),
            },
        };
        if (field.FieldType === "File" && locked) {
            return formValues[key] ? (<a href={safeFileUrl(formValues[key]) ?? undefined} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "#2563eb", textDecoration: "underline" }}>
          View File
        </a>) : (<span style={{ fontSize: 12, color: "#9ca3af" }}>No file</span>);
        }
        if (field.FieldType === "File") {
            return (<FileInputMobile dynamicKey={key} formValues={formValues} uploading={uploading} onFileUpload={onFileUpload} errors={errors}/>);
        }
        if (field.FieldType === "Date")
            return <DateInput {...commonProps}/>;
        if (field.FieldType === "Number")
            return <input {...commonProps} type="number"/>;
        if (field.FieldType === "Email")
            return <input {...commonProps} type="email"/>;
        return <input {...commonProps} type="text"/>;
    };
    return (
    // <div
    //   style={{
    //     minHeight: "100vh",
    //     background: "#f3f4f6",
    //     display: "flex",
    //     justifyContent: "center",
    //     alignItems: "flex-start",
    //     fontFamily: "'Segoe UI', Tahoma, sans-serif",
    //     boxSizing: "border-box",
    //   }}
    // >
    <div style={{
            minHeight: "100vh",
            width: "100%",
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            fontFamily: "'Segoe UI', Tahoma, sans-serif",
            overflowX: "hidden",
        }}>
      {/* ── TOP WAVE ── */}
      <TopWave />

      {/* ── HEADER ── */}
      <div style={{ padding: "16px 20px 0", textAlign: "center" }}>
        <img src="https://bizpole1.blob.core.windows.net/bizpole-one/1764418392852-Frame 2.png" alt="Bizpole" style={{
            width: 70,
            objectFit: "contain",
            marginBottom: 6,
            display: "block",
            marginLeft: "auto",
            marginRight: "auto",
        }}/>
        <h1 style={{
            fontSize: 17,
            fontWeight: 700,
            color: "#1f2937",
            margin: "0 0 2px",
        }}>
          {formName}
        </h1>
        <h2 style={{
            fontSize: 13,
            fontWeight: 700,
            color: "#1f2937",
            margin: "0 0 12px",
        }}>
          {subFormName}
        </h2>

        {/* Step indicator row */}
        <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 6,
        }}>
          <span style={{ fontSize: 11, color: "#6b7280" }}>
            Step {currentStep + 1} of {totalSteps}
          </span>
          <span style={{ fontSize: 11, color: "#6b7280", fontWeight: 600 }}>
            {section.SectionName}
          </span>
        </div>

        {/* Progress bar */}
        <div style={{
            height: 5,
            background: "#e5e7eb",
            borderRadius: 99,
            overflow: "hidden",
            marginBottom: 16,
        }}>
          <div style={{
            height: "100%",
            width: `${((currentStep + 1) / totalSteps) * 100}%`,
            background: "linear-gradient(90deg, #F3C625, #F0B100)",
            borderRadius: 99,
            transition: "width 0.3s ease",
        }}/>
        </div>
      </div>

      {/* ── SECTION CONTENT ── */}
      <div style={{
            flex: 1,
            padding: "0 20px 12px",
            overflowY: "auto",
            boxSizing: "border-box",
            minHeight: 0,
        }}>
        {currentStep === 0 && statusBanner}
        {/* Section title */}
        <div style={{ marginBottom: 14 }}>
          <div style={{
            fontSize: 11,
            fontWeight: 700,
            color: "#1f2937",
            letterSpacing: "0.07em",
            textTransform: "uppercase",
            marginBottom: 6,
        }}>
            {section.SectionName}
          </div>
          <div style={{ height: 1, background: "#e5e7eb" }}/>
        </div>

        {/* IsMultiple control */}
        {section.IsMultiple === 1 && (<div style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 12,
            }}>
            <label style={{ fontSize: 13, color: "#374151", fontWeight: 500 }}>
              How many {section.SectionName}?
            </label>
            <input type="number" min={repetitionFloor(section.SectionID)} style={{
                width: 64,
                padding: "5px 8px",
                border: "1px solid #d1d5db",
                borderRadius: 6,
                fontSize: 13,
                color: "#374151",
            }} value={sectionRepetitions[section.SectionID] ?? ""} onChange={(e) => {
                const val = e.target.value;
                if (val === "") {
                    onRepetitionChange(section.SectionID, "");
                    return;
                }
                const n = Number(val);
                onRepetitionChange(section.SectionID, n < 1 ? 1 : n);
            }}/>
          </div>)}

        {/* Repeated instances */}
        {Array.from({ length: repeat }).map((_, index) => (<div key={`${section.SectionID}-${index}`} style={{ marginBottom: 10 }}>
            {repeat > 1 && (<h3 style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#374151",
                    marginBottom: 8,
                }}>
                {section.SectionName} — #{index + 1}
              </h3>)}
            {/* Single column on mobile */}
            <div style={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: 10,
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
                    {renderField(field, index)}
                    <FieldStatusNote cell={cellsByKey[key]}/>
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
              {/* Field pagination controls
              {section.Fields.length > FIELDS_PER_PAGE && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    gap: 8,
                    marginTop: 12,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setFieldPage((p) => Math.max(0, p - 1))}
                    disabled={fieldPage === 0}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "1px solid #d1d5db",
                      background: fieldPage === 0 ? "#f3f4f6" : "#fff",
                      color: fieldPage === 0 ? "#9ca3af" : "#374151",
                      cursor: fieldPage === 0 ? "not-allowed" : "pointer",
                      fontSize: 13,
                      fontWeight: 500,
                    }}
                  >
                    Previous Fields
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFieldPage((p) =>
                        p + 1 <
                        Math.ceil(section.Fields.length / FIELDS_PER_PAGE)
                          ? p + 1
                          : p,
                      )
                    }
                    disabled={
                      fieldPage + 1 >=
                      Math.ceil(section.Fields.length / FIELDS_PER_PAGE)
                    }
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "1px solid #d1d5db",
                      background:
                        fieldPage + 1 >=
                        Math.ceil(section.Fields.length / FIELDS_PER_PAGE)
                          ? "#f3f4f6"
                          : "#fff",
                      color:
                        fieldPage + 1 >=
                        Math.ceil(section.Fields.length / FIELDS_PER_PAGE)
                          ? "#9ca3af"
                          : "#374151",
                      cursor:
                        fieldPage + 1 >=
                        Math.ceil(section.Fields.length / FIELDS_PER_PAGE)
                          ? "not-allowed"
                          : "pointer",
                      fontSize: 13,
                      fontWeight: 500,
                    }}
                  >
                    Next Fields
                  </button>
                </div>
              )} */}
            </div>
          </div>))}
      </div>

      {/* ── FOOTER (declaration on last step + nav buttons + wave) ── */}
      <div style={{ flexShrink: 0, width: "100%" }}>
        {/* Declaration — only on last step, and only while something is editable */}
        {isLastStep && canEdit && (<div style={{
                borderLeft: "4px solid #F5C518",
                background: "#fffef5",
                margin: "0 20px 14px",
                padding: "8px 12px",
                borderRadius: "0 4px 4px 0",
            }}>
            <label style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                cursor: "pointer",
            }}>
              <input type="checkbox" checked={consentAccepted} onChange={(e) => onConsentChange(e.target.checked)} style={{
                width: 14,
                height: 14,
                marginTop: 2,
                accentColor: "#F5C518",
                flexShrink: 0,
                cursor: "pointer",
            }}/>
              <span style={{
                fontSize: 11,
                color: "#4b5563",
                lineHeight: 1.6,
            }}>
                I hereby declare that all the information provided above is true
                and correct to the best of my knowledge. I understand that any
                false information may lead to rejection of my application or legal
                consequences.
              </span>
            </label>
          </div>)}

        {/* Error message */}
        {errorMsg && (<div style={{
                color: "#dc2626",
                textAlign: "center",
                fontSize: 12,
                marginBottom: 8,
                padding: "0 20px",
            }}>
            {errorMsg}
          </div>)}
        {/* Nav buttons */}
        <div style={{ padding: "0 20px 0" }}>
          {/* Previous — full width gray pill */}
          <button type="button" onClick={() => setCurrentStep((s) => Math.max(0, s - 1))} disabled={currentStep === 0} style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            width: "100%",
            padding: "10px 0",
            border: "none",
            borderRadius: 10,
            background: "#d1d5dc",
            fontSize: 13,
            fontWeight: 500,
            color: currentStep === 0 ? "#9ca3af" : "black",
            cursor: currentStep === 0 ? "not-allowed" : "pointer",
            marginBottom: 10,
        }}>
            ‹ Previous
          </button>

          {/* Reset + Next/Submit row */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 16,
        }}>
            {/* Reset */}
            <button type="button" onClick={() => {
            onReset();
            setCurrentStep(0);
        }} style={{
            flex: "0 0 42%",
            padding: "10px 0",
            border: "none",
            borderRadius: 10,
            background: "#d1d5dc",
            fontSize: 13,
            fontWeight: 600,
            color: "#374151",
            cursor: "pointer",
        }}>
              Reset
            </button>

            {/* Next or Submit */}
            {isLastStep && !canEdit ? null : isLastStep ? (<button type="button" onClick={onSubmit} disabled={!consentAccepted || submitting} style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "10px 0",
                border: "none",
                borderRadius: 10,
                background: consentAccepted ? "#F5C518" : "#e5e7eb",
                fontSize: 13,
                fontWeight: 700,
                color: consentAccepted ? "#1a1a1a" : "#9ca3af",
                cursor: consentAccepted ? "pointer" : "not-allowed",
            }}>
                Submit
              </button>) : (<button type="button" onClick={() => setCurrentStep((s) => Math.min(totalSteps - 1, s + 1))} style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "10px 0",
                border: "none",
                borderRadius: 10,
                background: "#F5C518",
                fontSize: 13,
                fontWeight: 700,
                color: "#1a1a1a",
                cursor: "pointer",
            }}>
                Next <span style={{ fontSize: 15 }}>›</span>
              </button>)}
          </div>
        </div>

        {/* Bottom wave */}
        <BottomWave />
      </div>
    </div>);
}
