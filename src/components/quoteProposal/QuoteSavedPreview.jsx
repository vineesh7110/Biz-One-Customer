// --- Copy Link Button ---
const CopyLinkButton = () => {
    const [copied, setCopied] = React.useState(false);
    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        }
        catch {
            setCopied(false);
        }
    };
    return (<button onClick={handleCopy} className="rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50 flex items-center gap-1" title="Copy link to clipboard" type="button">
      <span>Copy Link</span>
      {copied && <span className="text-green-600 font-semibold">✓</span>}
    </button>);
};
import React, { useEffect, useState, useRef, useMemo } from "react";
import { formatDate } from "./formatDate";
import { fetchFranchiseeById, approveQuote, statusQuote, getQuoteById } from "../../api/QuoteProposalApi";
// Franchisee details state
import { useParams, useNavigate } from "react-router-dom";
import CryptoJS from "crypto-js";
import Otppage from "./Otppage";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import TitlePage from "./TitlePage";
import { buildTitlePageContent, buildTitlePageCompany, MAIN_QUOTATION_ID, getTermsSummaryPoints } from "./proposalContentAdapters";
import ProposalServicePages from "./ProposalServicePages";
import { useProposalContent } from "./useProposalContent";
import { downloadProposalPdf } from "./downloadProposalPdf";
import QuoteReasonModal from "./QuoteReasonModal";
import { A4_PAGE_STYLE } from "./a4Page";
import A4Fit from "./A4Fit";
import LoadingSpinner from "./LoadingSpinner";
// --- Utilities ---------------------------------------------------------------
const fmt = (n) => n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});
export const Divider = ({ className = "", }) => <div className={`h-px w-full bg-neutral-200 ${className}`}/>;
export const LabeledRow = ({ label, value }) => (<div className="flex items-start gap-2 text-sm">
    <span className="min-w-28 text-neutral-500">{label}</span>
    <span className="font-medium text-neutral-900">{value ?? "—"}</span>
  </div>);
const QuoteSavedPreview = ({ onEdit }) => {
    // Terms acceptance state
    const [termsChecked, setTermsChecked] = useState(false);
    // Terms already accepted for good: approval requires acceptance, and a paid
    // quote was approved — the checkbox comes back ticked and locked.
    const [termsLocked, setTermsLocked] = useState(false);
    // Approve logic
    const [approveLoading, setApproveLoading] = useState(false);
    const [approveResult, setApproveResult] = useState(null);
    const [declineLoading, setDeclineLoading] = useState(false);
    const [declineResult, setDeclineResult] = useState(null);
    const { encrypted } = useParams();
    const navigate = useNavigate();
    const [quoteData, setQuoteData] = useState(null);
    // Start in loading so the first paint shows the spinner, not "No quote data found."
    const [loading, setLoading] = useState(Boolean(encrypted));
    const [error, setError] = useState(null);
    // Another revision of this quote was approved/paid — this link is superseded.
    const [linkExpired, setLinkExpired] = useState(false);
    const [expiredMessage, setExpiredMessage] = useState("");
    const [showOtp, setShowOtp] = useState({
        show: false,
    });
    const [apiRes, setApiRes] = useState(null);
    // Terms, per-service content/extras, bank account and cover stats.
    const proposalContent = useProposalContent(apiRes);
    const { coverStats } = proposalContent;
    // First 2 points of the main service's T&C, shown under the accept checkbox.
    const termsSummaryPoints = useMemo(() => getTermsSummaryPoints(proposalContent.terms, 2), [proposalContent.terms]);
    const pagesRef = useRef(null);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isRemarksModalVisible, setIsRemarksModalVisible] = useState(false); // State for modal visibility
    const [remarkInput, setRemarkInput] = useState(""); // State for remark input
    // Decline Reason Modal State
    const [isDeclineModalVisible, setIsDeclineModalVisible] = useState(false);
    const [declineReason, setDeclineReason] = useState("");
    const termsRef = useRef(null); // Reference for TermsAndConditions section
    const [franchiseeDetails, setFranchiseeDetails] = useState(null);
    useEffect(() => {
        async function fetchQuote() {
            if (!encrypted)
                return;
            setLoading(true);
            setError(null);
            try {
                const secret = import.meta.env.VITE_QUOTE_LINK_SECRET ||
                    "q3!9fKs7@pLzXr84$nmYtB!cVZdQ3";
                // Restore URL-safe Base64 (-→+, _→/) before decrypting
                const restored = encrypted.replace(/-/g, "+").replace(/_/g, "/");
                console.log("encrypted param:", encrypted);
                console.log("restored Base64:", restored);
                console.log("secret length:", secret.length, "| secret:", secret);
                const bytes = CryptoJS.AES.decrypt(restored, secret);
                const decrypted = bytes.toString(CryptoJS.enc.Utf8);
                console.log("Decrypted QuoteID:", decrypted);
                if (!decrypted)
                    throw new Error("Failed to decrypt QuoteID");
                const apiResData = await getQuoteById(decrypted);
                // Store full API response
                console.log(apiResData, "apires");
                if (!apiResData || !apiResData.ServiceDetails)
                    throw new Error("No quote data found.");
                // Fetch franchisee details using the FranchiseeID from the quote
                if (apiResData.FranchiseeID) {
                    fetchFranchiseeById(apiResData.FranchiseeID)
                        .then((data) => setFranchiseeDetails(data))
                        .catch(() => setFranchiseeDetails(null));
                }
                // getQuoteById returns the status as a label, not the numeric code, so
                // map labels back. A paid (converted) quote is NOT redirected — the
                // quote stays visible with a "Paid" badge in place of the actions.
                const STATUS_LABEL_CODES = {
                    "Quote Declined by Client": 2,
                    "Quote Modification Required": 4,
                };
                const status = apiResData.OrderID
                    ? 3
                    : STATUS_LABEL_CODES[String(apiResData.QuoteStatus)] ?? Number(apiResData.QuoteStatus);
                if (status === 4) {
                    console.log("Navigating to status page with status 4");
                    navigate(`/status-page?status=4`);
                }
                else if (status === 2) {
                    console.log("Navigating to status page with status 2");
                    navigate(`/status-page?status=2`);
                }
                else {
                    console.log("No matching status found for QuoteStatus:", status);
                }
                setApiRes(apiResData);
                // Prefill Terms & Conditions: locked once the quote is approved/paid;
                // before that, remember this viewer's tick for this quote.
                if (apiResData.IsApproved || apiResData.OrderID || apiResData.PaymentStatus === "success") {
                    setTermsChecked(true);
                    setTermsLocked(true);
                }
                else {
                    try {
                        if (localStorage.getItem(`quoteTermsAccepted_${apiResData.QuoteID}`) === "1") {
                            setTermsChecked(true);
                        }
                    }
                    catch {
                        // storage unavailable — leave unticked
                    }
                }
                const mainServiceID = apiResData.ServiceDetails?.[0]?.ServiceID;
                // Map API response to QuoteData immediately so the quote renders even if terms are missing
                setQuoteData({
                    headerTitle: apiResData.IsIndividual
                        ? "QUOTATION"
                        : "PACKAGE QUOTATION",
                    seller: franchiseeDetails
                        ? {
                            name: franchiseeDetails.DisplayName ||
                                franchiseeDetails.FranchiseeName ||
                                "Bizpole - Quotation",
                            addressLines: [
                                franchiseeDetails.AddressLine1 || "",
                                franchiseeDetails.AddressLine2 || "",
                                [
                                    franchiseeDetails.City,
                                    franchiseeDetails.State,
                                    franchiseeDetails.Country,
                                ]
                                    .filter(Boolean)
                                    .join(", "),
                                franchiseeDetails.Pincode
                                    ? `Pincode: ${franchiseeDetails.Pincode}`
                                    : "",
                            ].filter(Boolean),
                            phone: franchiseeDetails.Phone || "",
                            email: franchiseeDetails.Email || "",
                            website: franchiseeDetails.Website || "",
                            cin: franchiseeDetails.CIN || "",
                            pan: franchiseeDetails.PAN || "",
                            gstin: franchiseeDetails.GSTNumber || "",
                        }
                        : {
                            name: "Bizpole - Quotation",
                            addressLines: [
                                "2ND FLOOR, FALCON COMPLEX, OPP HPCL PETROL BUNK",
                                "NURANI, Palakkad City, Palakkad",
                                "Kerala, Palakkad, India, 678014",
                            ],
                            phone: "",
                            email: "",
                            website: "https://www.bizpole.in/",
                            cin: "U70200KL2023PTC083967",
                            pan: "AAMCB0068L",
                            gstin: "32AAMCB0068L1ZN",
                        },
                    buyer: {
                        name: apiResData.CustomerName || "",
                        addressLines: [apiResData.CompanyName || ""],
                        phone: "",
                        email: "",
                    },
                    locationBadge: apiResData.SourceOfSale || "",
                    lines: (apiResData.ServiceDetails || []).map((svc) => ({
                        serviceName: svc.ItemName,
                        hsnOrSac: svc.ServiceID ? String(svc.ServiceID) : undefined,
                        rate: Number(svc.ProfessionalFee || 0) +
                            Number(svc.VendorFee || 0) +
                            Number(svc.GovtFee || 0) +
                            Number(svc.ContractorFee || 0),
                        tax: Number(svc.GstAmount) || 0,
                        advance: Number(svc.AdvanceAmount) || 0,
                        total: Number(svc.Total) || 0,
                    })),
                    subTotal: (apiResData.ServiceDetails || []).reduce((sum, svc) => sum +
                        (Number(svc.ProfessionalFee || 0) +
                            Number(svc.VendorFee || 0) +
                            Number(svc.GovtFee || 0) +
                            Number(svc.ContractorFee || 0)), 0),
                    discount: (apiResData.ServiceDetails || []).reduce((sum, svc) => sum + (Number(svc.Discount) || 0), 0),
                    taxes: [
                        {
                            label: `GST (${apiResData.ServiceDetails?.[0]?.GSTPercent ?? 0}%)`,
                            amount: Number(apiResData.ServiceDetails?.[0]?.GSTPercent ?? 0),
                        },
                    ],
                    rounding: Number(apiResData.ServiceDetails?.[0]?.Rounding ?? 0),
                    grandTotal: (apiResData.ServiceDetails || []).reduce((sum, svc) => sum + (Number(svc.Total) || 0), 0),
                    advanceTotal: (apiResData.ServiceDetails || []).reduce((s, svc) => s + (Number(svc.AdvanceAmount) || 0), 0),
                    remainingAmount: (apiResData.ServiceDetails || []).reduce((sum, svc) => sum + (Number(svc.Total) || 0), 0) -
                        (apiResData.ServiceDetails || []).reduce((s, svc) => s + (Number(svc.AdvanceAmount) || 0), 0),
                    meta: {
                        placeOfSupply: "KERALA (32)",
                        quoteNumber: apiResData.QuoteCodeId || "",
                        quoteDate: formatDate(apiResData.QuoteDate ?? new Date()),
                        dueAmount: (apiResData.ServiceDetails || []).reduce((sum, svc) => sum + (Number(svc.Total) || 0), 0),
                    },
                    termsUrl: apiResData.TermsAndCondition || "",
                    mainServiceID,
                });
            }
            catch (err) {
                setLinkExpired(!!err?.data?.expired);
                if (err?.data?.message)
                    setExpiredMessage(err.data.message);
                setError(err?.message || "Error fetching quote data.");
                setQuoteData(null);
            }
            finally {
                setLoading(false);
            }
        }
        fetchQuote();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [encrypted]);
    const handleDownload = async () => {
        if (isDownloading || !pagesRef.current)
            return;
        setIsDownloading(true);
        try {
            await downloadProposalPdf(pagesRef.current, `${quoteData?.meta.quoteNumber || "quotation"}.pdf`);
        }
        catch (err) {
            console.error("Quote PDF download failed:", err);
            toast.error("Could not generate the PDF. Please try again.");
        }
        finally {
            setIsDownloading(false);
        }
    };
    const handleApprove = async () => {
        if (!quoteData || !termsChecked || !apiRes)
            return;
        setApproveLoading(true);
        setApproveResult(null);
        // Use values from apiRes
        const payload = {
            QuoteID: apiRes.QuoteID,
            phoneNumber: "+919947414953",
            email: apiRes.MailQuoteCustomers?.[0]?.Email || "sravin@bizpole.in",
            termsAccepted: 1,
        };
        try {
            const res = await approveQuote(payload);
            setApproveResult(res.message ||
                (res.success ? "OTP sent and quote approved!" : "Approval failed"));
            // Show OTP UI in-place instead of reloading the entire page
            setShowOtp({ show: true, quoteId: payload.QuoteID, sentTo: res.sentTo, expiresInSeconds: res.expiresInSeconds, attemptsLeft: res.attemptsLeft });
        }
        catch (err) {
            setApproveResult(err?.message || "Error approving quote");
        }
        setApproveLoading(false);
    };
    // Decline Reason Modal State
    const showDeclineModal = () => setIsDeclineModalVisible(true);
    const handleDeclineOk = async () => {
        setIsDeclineModalVisible(false);
        await handleDecline(declineReason);
        setDeclineReason("");
    };
    const handleDeclineCancel = () => {
        setIsDeclineModalVisible(false);
        setDeclineReason("");
    };
    // Update handleDecline to accept reason
    const handleDecline = async (reason) => {
        if (!quoteData || !apiRes)
            return;
        setDeclineLoading(true);
        setDeclineResult(null);
        const payload = {
            QuoteID: apiRes.QuoteID,
            status: 2,
            remark: reason || "Declined by customer",
        };
        try {
            const res = await statusQuote(payload);
            if (res.success) {
                toast.success("Quote declined successfully.");
                // window.location.reload();
                setDeclineResult('Quote declined successfully.');
                setDeclineLoading(false);
            }
            else {
                toast.error(res.message || "Failed to decline the quote.");
                setDeclineResult(res.message || "Failed to decline the quote.");
            }
        }
        catch (err) {
            // The server explains why (e.g. the quote is already converted to an order).
            toast.error(err?.message || "Error declining the quote.");
            setDeclineResult(err?.message || "Error declining the quote.");
        }
        setDeclineLoading(false);
    };
    const showRemarksModal = () => {
        setIsRemarksModalVisible(true);
    };
    const handleRemarksOk = async () => {
        setIsRemarksModalVisible(false);
        await handleModify(remarkInput); // Pass the remark to handleModify
        setRemarkInput(""); // Clear the input after submission
    };
    const handleRemarksCancel = () => {
        setIsRemarksModalVisible(false);
        setRemarkInput(""); // Clear the input if canceled
    };
    const handleModify = async (remark) => {
        if (!quoteData || !apiRes)
            return;
        const payload = {
            QuoteID: apiRes.QuoteID,
            status: 4, // Assuming 3 represents modification
            remark: remark || "Modified by customer", // Use the provided remark
        };
        try {
            const res = await statusQuote(payload);
            if (res.success) {
                navigate(`/status-page?status=4`);
                // setDeclineResult("Quote modified successfully.");
            }
            else {
                toast.error(res.message || "Failed to modify the quote.");
            }
        }
        catch (err) {
            toast.error(err?.message || "Error modifying the quote.");
        }
    };
    const handleShowTerms = () => {
        termsRef.current?.scrollIntoView({ behavior: "smooth" });
    };
    // Pay CTA on the per-service pages → back to the main quotation sheet,
    // where Approve / Pay lives.
    const handleShowMainQuotation = () => {
        document.getElementById(MAIN_QUOTATION_ID)?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    // Debug: log franchisee details
    // console.log("Franchisee Details:", franchiseeDetails);
    if (loading) {
        return (<div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner text="Loading quote..."/>
      </div>);
    }
    if (error && linkExpired) {
        return (<div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="text-4xl mb-3">⏱</div>
          <h1 className="text-xl font-semibold text-gray-800 mb-2">This quote link has expired</h1>
          <p className="text-sm text-gray-600">
            {expiredMessage ||
                "Another revision of this quote has been approved. Please use the latest quote link shared with you."}
          </p>
        </div>
      </div>);
    }
    if (error) {
        return <div className="p-8 text-center text-red-500">{error}</div>;
    }
    if (!quoteData) {
        return (<div className="p-8 text-center text-red-500">No quote data found.</div>);
    }
    console.log("QuoteData:", quoteData);
    if (showOtp.show && showOtp.quoteId) {
        // Normalize package/isIndividual/yearly values before preparing services for Otppage
        const normalizedIsIndividual = typeof apiRes?.IsIndividual !== "undefined" &&
            apiRes?.IsIndividual !== null
            ? Number(apiRes.IsIndividual)
            : 1;
        const normalizedPackageID = apiRes?.PackageID ?? apiRes?.PackageId ?? null;
        const isPackageSelected = normalizedPackageID !== null && normalizedPackageID !== undefined;
        // apiRes.IsMonthly likely indicates monthly pricing (1 = monthly). Convert to yearly flag expected by backend: yearly = (IsMonthly ? 0 : 1)
        const normalizedYearly = typeof apiRes?.IsMonthly !== "undefined" && apiRes?.IsMonthly !== null
            ? apiRes.IsMonthly
                ? 0
                : 1
            : 0;
        // Prepare the services array for Otppage — if a package is selected and advance is 0, send svc.Total as AdvanceAmt
        const services = apiRes && Array.isArray(apiRes.ServiceDetails)
            ? apiRes.ServiceDetails.map((svc) => {
                const advNum = Number(svc.AdvanceAmount || 0);
                const totalNum = Number(svc.Total || 0);
                const AdvanceAmt = isPackageSelected && advNum === 0 ? totalNum : advNum;
                return {
                    StateID: svc.StateID,
                    ServiceID: svc.ServiceID,
                    AdvanceAmt,
                    // The quote line's own fees — Otppage falls back to these for any
                    // service the price master has no row for (see withQuoteFallback).
                    ServiceName: svc.ItemName || svc.ServiceName || "",
                    ProfessionalFee: svc.ProfessionalFee,
                    VendorFee: svc.VendorFee,
                    ContractFee: svc.ContractorFee ?? svc.ContractFee,
                    GovernmentFee: svc.GovtFee ?? svc.GovernmentFee,
                };
            })
            : [];
        console.log(services);
        // Calculate start and end date based on approval (today) and duration (12 months)
        function formatDate(date) {
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${date.getFullYear()}-${month}-${day}`;
        }
        const approvalDate = new Date();
        const durationMonths = 12; // You can make this dynamic if needed
        const startDate = approvalDate;
        const endDate = new Date(startDate);
        endDate.setMonth(endDate.getMonth() + durationMonths);
        const reccaringdata = {
            startDate: formatDate(startDate),
            endDate: formatDate(endDate),
            paymentMode: ["EN"], // Always EN
            frequency: apiRes?.IsMonthly === 1 ? "monthly" : "yearly"
        };
        return (<Otppage reccaringdata={reccaringdata} quoteId={showOtp.quoteId} services={services} mailQuoteCustomers={apiRes?.MailQuoteCustomers || []} quoteCustomer={{ companyName: apiRes?.CompanyName, email: apiRes?.CustomerEmail, phone: apiRes?.CustomerMobile }} StateID={apiRes.StateID || []} isIndividual={normalizedIsIndividual} PackageID={normalizedPackageID} yearly={normalizedYearly} ismanual={apiRes?.is_manual} skipOtp={!!showOtp.skipOtp} otpSentTo={showOtp.sentTo} otpExpiresInSeconds={showOtp.expiresInSeconds} otpAttemptsLeft={showOtp.attemptsLeft}/>);
    }
    // Customer actions below the quote: paid → "Paid" badge only; approved but
    // payment not successful → "Pay" only; otherwise Approve / Decline / Modify.
    const isPaid = !!apiRes?.OrderID || apiRes?.PaymentStatus === "success";
    const isApprovedUnpaid = !isPaid && !!apiRes?.IsApproved;
    const latestPaymentStatus = String(apiRes?.PaymentStatus || "").toLowerCase();
    const latestPaymentOpen = !isPaid && !apiRes?.PaymentIsRejected && ["initiated", "pending", "partial"].includes(latestPaymentStatus);
    // An unfinished online (gateway) payment — offer Pay again, even on a quote
    // created for manual payment. Starting a new payment retires the old link.
    const hasOpenOnlinePayment = latestPaymentOpen && apiRes?.PaymentIsManual === false;
    // A staff-recorded receipt awaiting Accounts' verification — nothing to pay.
    const hasManualReceiptPending = !isPaid && apiRes?.PaymentIsManual === true && !apiRes?.PaymentIsRejected && !apiRes?.PaymentIsVerified;
    const showPayOnly = hasOpenOnlinePayment || (isApprovedUnpaid && apiRes?.is_manual !== 1);
    // Expired (15 days without approval / payment, or replaced by a newer
    // version): the quote stays readable, the actions give way to a notice.
    const isExpired = !isPaid && String(apiRes?.QuoteStatus) === "Quote Expired";
    const expiredNotice = apiRes?.ExpiryReason === "superseded"
        ? "This quotation has been replaced by a newer version. Please use the latest quote link shared with you."
        : "This quotation is no longer valid. Please contact your relationship manager for an updated quote.";
    // Any taxed line means the total includes tax — not just the first line.
    const totalGstAmount = (apiRes?.ServiceDetails ?? []).reduce((sum, s) => sum + Number(s.GstAmount || s.GSTAmount || 0), 0);
    const displaySeller = franchiseeDetails
        ? {
            name: franchiseeDetails.DisplayName ||
                franchiseeDetails.FranchiseeName ||
                "Bizpole - Quotation",
            addressLines: [
                franchiseeDetails.AddressLine1 || "",
                franchiseeDetails.AddressLine2 || "",
                [
                    franchiseeDetails.City,
                    franchiseeDetails.State,
                    franchiseeDetails.Country,
                ]
                    .filter(Boolean)
                    .join(", "),
                franchiseeDetails.Pincode
                    ? `Pincode: ${franchiseeDetails.Pincode}`
                    : "",
            ].filter(Boolean),
            phone: franchiseeDetails.Phone || "",
            email: franchiseeDetails.Email || "",
            website: franchiseeDetails.Website || "",
            cin: franchiseeDetails.CIN || "",
            pan: franchiseeDetails.PAN || "",
            gstin: franchiseeDetails.GSTNumber || "",
        }
        : quoteData.seller;
    return (<div ref={pagesRef} className="w-full min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <ToastContainer position="top-right" autoClose={3000} />
      {/* Sticky toolbar */}
      <div className="sticky top-0 z-20 border-b bg-white print:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-3 py-2 sm:px-4 sm:py-3">
          <div className="text-right">
            <img src="/image.png" alt="Bizpole Logo" className="h-10 w-auto object-contain sm:h-16"/>
          </div>
          <div className="flex shrink-0 items-center gap-2 print:hidden">
            {onEdit && (<button onClick={onEdit} className="rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50">
                Edit
              </button>)}
            <CopyLinkButton />
            <button onClick={handleDownload} disabled={isDownloading} className="rounded-xl bg-[#F3C625] px-3 py-2 text-sm font-semibold text-black shadow hover:bg-yellow-400 disabled:opacity-60">
              {isDownloading ? "Downloading..." : "Download"}
            </button>
          </div>
        </div>
      </div>

      {/* Cover page */}
      <div className="mx-auto my-4 max-w-5xl px-3 sm:my-6 sm:px-4 print:my-0 print:max-w-none print:px-0">
        <A4Fit>
          <TitlePage content={buildTitlePageContent({
            company: buildTitlePageCompany(apiRes?.franchiseeDetails),
            quoteNumber: quoteData.meta.quoteNumber,
            quoteDate: quoteData.meta.quoteDate,
            liveStats: coverStats,
        })}/>
        </A4Fit>
      </div>

      {/* A4 canvas — full A4 from md up; reflows to the screen below that so
            the terms and Approve / Pay stay usable on a phone. */}
      <div className="mx-auto my-4 max-w-5xl px-3 sm:my-6 sm:px-4 print:my-0 print:max-w-none print:px-0">
        {isExpired && (<div className="mx-auto mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-800 print:hidden" style={{ maxWidth: A4_PAGE_STYLE.width }} data-html2canvas-ignore>
            <span className="font-semibold">Quotation Expired.</span> {expiredNotice}
          </div>)}
        <div id={MAIN_QUOTATION_ID} data-a4-responsive className="printSection mx-auto flex w-full scroll-mt-20 flex-col justify-between bg-white p-4 border-2 sm:scroll-mt-28 sm:p-6 md:min-h-[297mm] md:p-8 lg:p-10 print:min-h-[297mm] print:rounded-none print:shadow-none print:ring-0" style={{
            maxWidth: A4_PAGE_STYLE.width,
            backgroundImage: "url('/Vector.png')",
            backgroundSize: "150%", // Increased zoom level
            backgroundPosition: "center",
        }}>
          {/* Header with Logo and Title */}
          <div className="mb-6 flex items-center justify-between gap-3 sm:mb-8 sm:items-start">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-wider sm:text-4xl" style={{ color: "#F3C625" }}>
                  QUOTATION
                </h1>
              </div>
            </div>
            <div className="text-right">
              <img src="/image.png" alt="Bizpole Logo" className="h-10 w-auto object-contain sm:h-16"/>
            </div>
          </div>

          <div className="border-t-2 mb-6 gap-8 py-4 sm:mb-8">
            <div className="flex items-center gap-4 col-span-2">
              <div className="mb-4 grid w-full grid-cols-1 gap-6 sm:mb-8 sm:grid-cols-2 sm:gap-8">
                <div>
                  {/* <div className="bg-gray-100 text-gray-800 font-semibold text-sm px-3 py-1 inline-block mb-2">
          FROM
        </div> */}
                  <div className="space-y-1">
                    <div className="text-base font-semibold text-gray-900">
                      {displaySeller.name}
                    </div>
                    {displaySeller.addressLines &&
            displaySeller.addressLines.map((line, i) => line ? (<div key={i} className="text-sm text-gray-700">
                            {line}
                          </div>) : null)}
                    {displaySeller.city && (<div className="text-sm text-gray-700">
                        City: {displaySeller.city}
                      </div>)}
                    {displaySeller.state && (<div className="text-sm text-gray-700">
                        State: {displaySeller.state}
                      </div>)}
                    {displaySeller.country && (<div className="text-sm text-gray-700">
                        Country: {displaySeller.country}
                      </div>)}
                    {displaySeller.pincode && (<div className="text-sm text-gray-700">
                        Pincode: {displaySeller.pincode}
                      </div>)}
                    {displaySeller.phone && (<div className="text-sm text-gray-700">
                        Mobile: {displaySeller.phone}
                      </div>)}
                    {displaySeller.email && (<div className="text-sm text-gray-700">
                        Email: {displaySeller.email}
                      </div>)}
                    {displaySeller.website && (<div className="text-sm text-gray-700">
                        Website: {displaySeller.website}
                      </div>)}
                    <div className="bg-yellow-100">
                      {displaySeller.gstin && (<div className="text-sm text-gray-700">
                          GSTIN: {displaySeller.gstin}
                        </div>)}
                      {displaySeller.cin && (<div className="text-sm text-gray-700">
                          CIN: {displaySeller.cin}
                        </div>)}
                      {displaySeller.pan && (<div className="text-sm text-gray-700">
                          PAN: {displaySeller.pan}
                        </div>)}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-start sm:items-end sm:text-right">
                  <div className="mb-1 py-1 text-sm text-gray-800 sm:px-3">
                    Bill To
                  </div>
                  <div className="space-y-1">
                    <div className="text-gray-900 font-bold">
                      {quoteData.buyer.name}
                    </div>
                    {quoteData.buyer.addressLines &&
            quoteData.buyer.addressLines.map((line, i) => (<div key={i} className="text-sm text-gray-700">
                          {line}
                        </div>))}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 col-span-1 sm:pl-4">
            {/* Quote Details */}
            <div className="mb-6 grid w-full grid-cols-1 gap-3 rounded-md bg-yellow-100 p-3 text-sm sm:mb-8 sm:grid-cols-2 sm:gap-4 sm:p-4">
              <div className="col-span-1 space-y-3 sm:space-y-4">
                <div className="flex justify-between">
                  <div className=" text-gray-700 mr-1">Date :</div>
                  <div className="font-semibold text-gray-900">
                    {quoteData.meta.quoteDate}
                  </div>
                </div>
                <div className="flex justify-between">
                  <div className=" text-gray-700 mr-1">Quote Number :</div>
                  <div className="font-semibold text-gray-900">
                    {quoteData.meta.quoteNumber}
                  </div>
                </div>
                <div className="flex justify-between">
                  <div className=" text-gray-700 mr-1">Quote Total Amount:</div>
                  <div className=" font-semibold text-gray-900">
                    ₹ {fmt(quoteData.meta.dueAmount ?? 0)}
                  </div>
                </div>
              </div>
              <div className="col-span-1 space-y-3 sm:space-y-4">
                <div className="flex justify-between">
                  <div className=" text-gray-700 mr-1">P.O/S.O Number :</div>
                  <div className="font-semibold text-gray-900">
                    {quoteData.meta.quoteNumber}
                  </div>
                </div>
                <div className="flex justify-between">
                  <div className=" text-gray-700 mr-1">P.O/S.O Date :</div>
                  <div className="font-semibold text-gray-900">
                    {quoteData.meta.quoteDate}
                  </div>
                </div>
                <div className="flex justify-between">
                  <div className=" text-gray-700 mr-1">Quote Due Amount:</div>
                  <div className=" font-semibold text-gray-900">
                    ₹{fmt(quoteData.remainingAmount ?? 0)}
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* TO and FROM section */}
          <Divider className="my-6 sm:my-8"/>

          {/* Services Table */}
          <div className="mb-6 overflow-x-auto rounded-md border sm:mb-8">
            <table className="w-full text-sm sm:text-base">
              <thead className="">
                <tr className=" text-black " style={{ backgroundColor: "#F3C625" }}>
                  <th className="text-left px-4 py-3 font-semibold">Service</th>
                  <th className="text-right px-4 py-3 font-semibold">Rate</th>
                  {/* <th className="text-right px-4 py-3 font-semibold">TAX</th> */}
                  <th className="text-right px-4 py-3 font-semibold">
                    Service Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {quoteData.lines.map((line, i) => (<tr key={i} className="border-b border-gray-200">
                    <td className="px-4 py-3 text-gray-900">
                      {line.serviceName}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-900">
                      ₹{line.rate}
                    </td>
                    {/* <td className="px-4 py-3 text-right text-gray-900">
              {line.tax}
            </td> */}
                    {/* <td className="px-4 py-3 text-right text-gray-900">
              ₹
              {(Number((line as any).advance) || 0).toLocaleString(
                "en-IN",
                { minimumFractionDigits: 2 }
              )}
            </td> */}
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">
                      ₹{line.total}
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>

          {/* Totals Section */}
          <div className="mb-6 flex justify-end sm:mb-8">
            <div className="w-full space-y-2 text-sm sm:w-96">
              {/* SUBTOTAL before tax */}
              {quoteData.discount !== 0 && (<div className="flex justify-between">
                  <span className="font-semibold text-gray-700">Discount</span>
                  <span className="font-semibold text-gray-900 whitespace-nowrap">
                    ₹{fmt(quoteData.discount ?? 0)}
                  </span>
                </div>)}
              {/* GST Split Section */}
              {/* {gstSplit.CGST !== 0 && (
          <div className="flex justify-between">
            <span className="font-semibold text-gray-700">CGST 9%</span>
            <span className="font-semibold text-gray-900">
              ₹{fmt(gstSplit.CGST)}
            </span>
          </div>
        )}
        {gstSplit.SGST !== 0 && (
          <div className="flex justify-between">
            <span className="font-semibold text-gray-700">SGST 9%</span>
            <span className="font-semibold text-gray-900">
              ₹{fmt(gstSplit.SGST)}
            </span>
          </div>
        )}
        {gstSplit.IGST !== 0 && (
          <div className="flex justify-between">
            <span className="font-semibold text-gray-700">IGST 18%</span>
            <span className="font-semibold text-gray-900">
              ₹{fmt(gstSplit.IGST)}
            </span>
          </div>
        )} */}
              <div className="border-t border-gray-300 pt-2">
                <div className="flex items-center justify-between gap-2 text-base font-bold sm:text-lg">
                  <span className="text-gray-700">
                    Total Amount
                    {totalGstAmount > 0 && (<span className="ml-1 text-xs font-normal text-gray-500">
                        (Incl. All Taxes)
                      </span>)}
                  </span>
                  <span className="text-gray-900">
                    ₹{fmt(quoteData.grandTotal)}
                  </span>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-gray-700">Advance</span>
                <span className="font-semibold text-gray-900 whitespace-nowrap">
                  ₹{fmt(quoteData.advanceTotal ?? 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-gray-700">
                  Remaining Amount
                </span>
                <span className="font-semibold text-gray-900">
                  ₹{fmt(quoteData.remainingAmount ?? 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Terms and Conditions */}
          <div className="mb-4">
            <div className="flex  items-start mb-4">
              <div className=""></div>
              <label className="flex items-start gap-2 sm:items-center">
                <input type="checkbox" checked={termsChecked} disabled={termsLocked} onChange={(e) => {
            const checked = e.target.checked;
            setTermsChecked(checked);
            try {
                const key = `quoteTermsAccepted_${apiRes?.QuoteID}`;
                if (checked)
                    localStorage.setItem(key, "1");
                else
                    localStorage.removeItem(key);
            }
            catch {
                // storage unavailable — the tick still applies this visit
            }
        }} className={`rounded border-gray-300 ${termsLocked ? "cursor-not-allowed" : ""}`}/>
                <button onClick={handleShowTerms} className="text-left text-sm text-blue-700 underline">
                  {termsLocked ? "Terms & Conditions accepted" : "I accept the Terms & Conditions"}
                </button>
              </label>
            </div>
            {termsSummaryPoints.length > 0 && (<ul className="text-sm text-gray-700 space-y-1">
                {termsSummaryPoints.map((point, i) => (<li key={i}>• {point}</li>))}
              </ul>)}
          </div>

          {/* Signature Section */}
          <div className="mb-6 flex flex-col-reverse items-stretch gap-6 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="w-48 h-px bg-gray-400"></div>
              <div className="text-sm font-semibold text-gray-700 mt-4">
                CONTRACTOR SIGNATURE
              </div>
            </div>
            <div className="">
              {/* Action Buttons - Outside the sheet */}
              <div className="mt-2 bg-white p-0 sm:p-6 print:hidden" data-html2canvas-ignore>
                <div className="flex flex-col items-center gap-4">
                  {isPaid ? (
        // Paid — the quote stays viewable, with no further actions.
        <span className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-green-100 text-green-800 font-semibold">
                      ✓ Paid{apiRes?.OrderCodeId ? ` · Order ${apiRes.OrderCodeId}` : ""}
                    </span>) : isExpired ? (<div className="flex flex-col items-center gap-2 text-center max-w-xs">
                      <span className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-red-100 text-red-800 font-semibold">
                        Quotation Expired
                      </span>
                      <span className="text-sm text-gray-600">{expiredNotice}</span>
                    </div>) : apiRes?.PaymentBlockReason ? (<span className="text-sm text-gray-600 font-medium text-center max-w-xs">
                      {apiRes.PaymentBlockReason}
                    </span>) : hasManualReceiptPending ? (<span className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-yellow-100 text-yellow-800 font-semibold">
                      Payment received · awaiting verification
                    </span>) : showPayOnly ? (
        // Approved, or an online payment left unfinished — only Pay.
        <div className="flex flex-col items-center gap-2">
                      {hasOpenOnlinePayment && (<span className="text-sm text-yellow-800 font-medium">Payment pending</span>)}
                      <button type="button" className="px-6 py-2 rounded-lg text-white font-medium bg-green-600 hover:bg-green-700" onClick={() => setShowOtp({ show: true, quoteId: apiRes.QuoteID, skipOtp: true })}>
                        Pay
                      </button>
                    </div>) : isApprovedUnpaid ? (
        // Manual-payment quote — collected offline by staff.
        <span className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-yellow-100 text-yellow-800 font-semibold">
                      Approved · Payment pending
                    </span>) : (<div className="flex flex-wrap justify-center gap-3">
                    <button type="button" className={`px-4 py-2 rounded-lg text-white font-medium ${termsChecked && apiRes?.isLatestRevision !== false
                ? "bg-green-600 hover:bg-green-700"
                : "bg-gray-400 cursor-not-allowed"}`} onClick={handleApprove} disabled={approveLoading || !termsChecked || apiRes?.isLatestRevision === false}>
                      {approveLoading
                ? "Approving..."
                : apiRes?.is_manual === 1
                    ? "Approve"
                    : "Approve And Pay Advance"}
                    </button>
                    <button type="button" className="px-4 py-2 rounded-lg text-white font-medium bg-red-600 hover:bg-red-700" onClick={showDeclineModal} disabled={declineLoading}>
                      {declineLoading ? "Declining..." : "Decline"}
                    </button>
                    <button type="button" className="px-4 py-2 rounded-lg text-white font-medium bg-blue-600 hover:bg-blue-700" onClick={() => {
                console.log("Modify button clicked"); // Debugging log
                showRemarksModal();
            }}>
                      Modify
                    </button>
                  </div>)}
                  {approveResult && (<span className="text-sm text-green-700 font-medium">
                      {approveResult}
                    </span>)}
                  {declineResult && (<span className="text-sm text-red-700 font-medium">
                      {declineResult}
                    </span>)}
                </div>
              </div>
            </div>
          </div>
          <div className="w-98 h-px bg-gray-400"></div>
          <div className="flex justify-between items-end mt-4">
            <div></div>
            <div className="text-center">
              <div className="text-2xl font-bold mt-4" style={{ color: "#F3C625" }}>
                THANK YOU!
              </div>
            </div>
          </div>
        </div>

        {/* Per-service detail pages, Reach page and Terms sheets */}
        <ProposalServicePages serviceDetails={apiRes?.ServiceDetails || []} content={proposalContent} termsRef={termsRef} onPay={handleShowMainQuotation}/>
      </div>

      {/* Remarks Modal */}
      <QuoteReasonModal open={isRemarksModalVisible} title="Request Modification" subtitle="Tell us what you'd like changed in this quote." placeholder="Enter your modification request..." value={remarkInput} onChange={setRemarkInput} onSubmit={handleRemarksOk} onCancel={handleRemarksCancel}/>

      {/* Decline Reason Modal */}
      <QuoteReasonModal open={isDeclineModalVisible} title="Decline Quote" subtitle="Let us know why you're declining this quote." placeholder="Enter your reason for declining..." value={declineReason} onChange={setDeclineReason} onSubmit={handleDeclineOk} onCancel={handleDeclineCancel} submitting={declineLoading}/>

      {/* Print styles */}
      <style>{`
       @media print {
  body * {
    visibility: hidden;
  }

  .printSection, .printSection * {
    visibility: visible;
  }

  /* One A4 sheet per proposal page, in document order. */
  @page {
    size: A4;
    margin: 0;
  }

  .printSection {
    margin: 0 auto !important;
    border: 0 !important;
    break-after: page;
    page-break-after: always;
  }
}

      `}</style>
      {/* Add styles for background and text color */}
    </div>);
};
export default QuoteSavedPreview;
