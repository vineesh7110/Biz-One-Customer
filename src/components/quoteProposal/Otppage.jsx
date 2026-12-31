import { initiatePayment, initiateAutoDebitMandate, verifyOtp, bulkApproveServicePrice, approveQuote } from "../../api/QuoteProposalApi";
import { states } from "./states.js";
import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { allocatePayment } from "../../utils/allocatePayment";
import { CheckCircle, Clock, CreditCard, ExternalLink, } from "lucide-react";
import { motion } from "framer-motion";
import PaymentNoticeDialog from "../PaymentNoticeDialog";
import { usePaymentInProgress, ownHoldSecondsLeft, fetchCheckoutStatus, fmtWait } from "../../utils/paymentInProgress";

// Codes POST /initiate answers with when it refuses a new checkout because a
// payment on this quote is already received / in progress / could not be
// checked (server: utils/gatewayPaymentGuard.js).
const GUARD_CODES = ["PAYMENT_ALREADY_RECEIVED", "PAYMENT_IN_PROGRESS", "PAYMENT_STATUS_UNKNOWN"];
const isGuardCode = (code) => GUARD_CODES.includes(code);
// The advance must be worked out on what THIS quote actually charges — the
// customer approved the quote, not the price master. The bulk price-master
// lookup (per state + service) can differ from the quote (a website
// apply-flow quote, a staff-edited price) or have no row at all, which
// silently undercharged the advance (e.g. 30% of a ₹562 master price on a
// ₹1,769 quote). So each service uses its quote line's fees; the master row
// is only a fallback for a quote line that carries no fees, and still
// supplies the row metadata (ID / ServiceName) when present.
function withQuoteFallback(bulkRes, services) {
    const rows = Array.isArray(bulkRes) ? bulkRes : Array.isArray(bulkRes?.data) ? bulkRes.data : [];
    if (!Array.isArray(services) || services.length === 0)
        return rows;
    const byService = new Map(rows.map((r) => [String(r.ServiceID), r]));
    return services
        .map((s) => {
        const row = byService.get(String(s.ServiceID));
        const fees = [s.ProfessionalFee, s.VendorFee, s.ContractFee, s.GovernmentFee].map((v) => Number(v) || 0);
        if (fees.every((v) => v === 0))
            return row || null; // quote line has no fees — master (if any)
        return {
            ...(row || {}),
            ID: row?.ID ?? 0,
            ServiceID: s.ServiceID,
            StateID: row?.StateID ?? s.StateID,
            ServiceName: s.ServiceName || row?.ServiceName || "",
            ProfessionalFee: String(fees[0]),
            VendorFee: String(fees[1]),
            ContractFee: String(fees[2]),
            GovernmentFee: String(fees[3]),
        };
    })
        .filter(Boolean);
}
// Quote approval OTP length — must match generateOtp in the server's
// quoteApproveModel.js.
const OTP_LENGTH = 4;
// Defaults when the server doesn't say — match quoteApproveModel.js (5 min OTP,
// 5 wrong tries).
const OTP_VALID_SECONDS = 5 * 60;
const OTP_MAX_ATTEMPTS = 5;
const formatMmSs = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
// Fallback masking when the server didn't return sentTo — keep it in step with
// maskEmail / maskMobile in the server's quoteApproveModel.js.
const maskEmail = (email) => {
    const [local, domain] = String(email || "").split("@");
    if (!local || !domain)
        return null;
    return `${local.slice(0, 2)}${"*".repeat(Math.max(local.length - 2, 3))}@${domain}`;
};
const maskMobile = (mobile) => {
    const digits = String(mobile || "").replace(/\D/g, "").slice(-10);
    if (digits.length < 4)
        return null;
    return `${"*".repeat(digits.length - 4)}${digits.slice(-4)}`;
};
const Otppage = ({ quoteId, services, mailQuoteCustomers, StateID, isIndividual, PackageID, yearly, ismanual, reccaringdata, skipOtp = false, otpSentTo, otpExpiresInSeconds, otpAttemptsLeft, quoteCustomer }) => {
    // Find state id from mailQuoteCustomers[0]?.State
    console.log("ismanual", ismanual);
    // Customer mobile is stored with the 91 prefix; payments want the 10-digit number.
    const quoteCustomerPhone = String(quoteCustomer?.phone || "").replace(/\D/g, "").slice(-10);
    // Compute total AdvanceAmt from incoming services and set advanceAmount
    const computedAdvanceTotal = React.useMemo(() => {
        if (!Array.isArray(services) || services.length === 0)
            return 0;
        const total = services.reduce((sum, s) => {
            const val = s?.AdvanceAmt ?? s?.AdvanceAmount ?? s?.AdvanceAmountStr ?? 0;
            const num = typeof val === 'string' ? parseFloat(val.replace(/,/g, '')) : Number(val || 0);
            return sum + (isNaN(num) ? 0 : num);
        }, 0);
        return Math.round(total * 100) / 100;
    }, [services]);
    console.log(computedAdvanceTotal, services, 'Computed total AdvanceAmt from services (memo)');
    // Initialize advanceAmount from computedAdvanceTotal on mount / when computed changes
    // State for payment method selection (for recurring payments)
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");
    const [showPaymentMethodSelect, setShowPaymentMethodSelect] = useState(false);
    React.useEffect(() => {
        if (computedAdvanceTotal > 0) {
            setAdvanceAmount(computedAdvanceTotal);
            console.log('Computed total AdvanceAmt from services (memo):', computedAdvanceTotal);
        }
    }, [computedAdvanceTotal]);
    React.useEffect(() => {
        if (mailQuoteCustomers && mailQuoteCustomers[0]?.State) {
            const customerState = mailQuoteCustomers[0].State.trim().toLowerCase();
            const found = states.find((s) => s.state_name.toLowerCase() === customerState);
            if (found) {
                console.log('Matched State ID:', found.id);
            }
            else {
                console.log('No matching state found for', customerState);
            }
        }
    }, [mailQuoteCustomers]);
    const [otp, setOtp] = useState(() => Array(OTP_LENGTH).fill(""));
    const [error, setError] = useState("");
    const [bulkApproveData, setBulkApproveData] = useState(null);
    const [_, setAdvanceAmount] = useState(0);
    // Persist approved and otpVerified state in localStorage to survive refresh
    const [approved, setApproved] = useState(() => {
        const stored = localStorage.getItem('otp_approved');
        return stored === 'false';
    });
    const [__, setOtpVerified] = useState(() => {
        const stored = localStorage.getItem('otp_verified');
        return stored === 'false';
    });
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const inputsRef = useRef([]);
    const [allocationResult, setAllocationResult] = useState(null);
    const [paymentUrl, setPaymentUrl] = useState(null);
    // "Payment in progress": held ~3 min after this browser opens a checkout,
    // and shown while a checkout is open elsewhere (utils/paymentInProgress.js).
    const hold = usePaymentInProgress(quoteId ? Number(quoteId) : null);
    const lastPayloadRef = useRef(null);
    const [checkingPayment, setCheckingPayment] = useState(false);
    const [guardMessage, setGuardMessage] = useState(null);
    const [alreadyPaid, setAlreadyPaid] = useState(false);
    const [showAlreadyPaid, setShowAlreadyPaid] = useState(false);
    // POST /initiate: the server asks Easebuzz about an open checkout before it
    // starts a new one, and refuses with a guard code when a payment is paid /
    // in progress. openNow = the customer tapped Proceed: open it straight away.
    const runInitiate = async (payload, openNow = false) => {
        if (!payload)
            return;
        setCheckingPayment(true);
        setError("");
        try {
            // A retry is a new checkout: it needs its own txnid (the server retires
            // the customer's previous unpaid link when a new one starts).
            const body = openNow ? { ...payload, txnid: `Q${quoteId}_${Date.now()}` } : payload;
            if (openNow)
                lastPayloadRef.current = body;
            const res = await initiatePayment(body);
            if (res && res.paymentUrl) {
                setGuardMessage(null);
                setPaymentUrl(res.paymentUrl);
                if (openNow) {
                    paymentOpenedRef.current = true;
                    hold.startedHere();
                    // Same tab: after an await, phones block window.open as a pop-up.
                    // The hold is in localStorage, so coming back still shows it.
                    window.location.assign(res.paymentUrl);
                }
            }
            else if (res && isGuardCode(res.code)) {
                setGuardMessage(res.message || null);
                if (res.code === "PAYMENT_ALREADY_RECEIVED") {
                    setAlreadyPaid(true);
                    setShowAlreadyPaid(true);
                }
                else {
                    hold.refresh();
                    setShowWait(true);
                }
            }
            else {
                console.error('Payment URL missing in response:', res);
                setError(res?.message || "Could not start the payment. Please try again.");
            }
        }
        catch (err) {
            console.error('initiatePayment error:', err);
            setError("We couldn't reach the payment gateway. Tap Proceed to Payment to try again.");
        }
        setCheckingPayment(false);
    };
    const [isHovered, setIsHovered] = useState(false);
    const [timer, setTimer] = useState(30);
    const [canResend, setCanResend] = useState(false);
    const [servicePayment, setServicePayment] = useState([]);
    const [sentTo, setSentTo] = useState(otpSentTo);
    const [expirySeconds, setExpirySeconds] = useState(otpExpiresInSeconds ?? OTP_VALID_SECONDS);
    const [attemptsLeft, setAttemptsLeft] = useState(otpAttemptsLeft ?? OTP_MAX_ATTEMPTS);
    const [lockSeconds, setLockSeconds] = useState(0);
    const isLocked = lockSeconds > 0;
    const isExpired = expirySeconds <= 0;
    // Wrong / expired OTP: show the server's message, track attempts, lock on the
    // 5th miss, and clear the boxes for the next try.
    const handleVerifyFailure = (response) => {
        setError(response.message || "Incorrect OTP");
        if (typeof response.attemptsLeft === "number")
            setAttemptsLeft(response.attemptsLeft);
        if (response.lockedForSeconds && response.lockedForSeconds > 0)
            setLockSeconds(response.lockedForSeconds);
        setOtp(Array(OTP_LENGTH).fill(""));
        setTimeout(() => inputsRef.current[0]?.focus(), 0);
    };
    // OTP validity and lockout countdowns.
    useEffect(() => {
        const interval = setInterval(() => {
            setExpirySeconds((s) => (s > 0 ? s - 1 : 0));
            setLockSeconds((s) => (s > 0 ? s - 1 : 0));
        }, 1000);
        return () => clearInterval(interval);
    }, []);
    // Lockout over: the burned OTP is gone, so they need a fresh one.
    const wasLockedRef = useRef(false);
    useEffect(() => {
        if (isLocked) {
            wasLockedRef.current = true;
        }
        else if (wasLockedRef.current) {
            wasLockedRef.current = false;
            setError("You can request a new OTP now.");
            setAttemptsLeft(OTP_MAX_ATTEMPTS);
            setExpirySeconds(0);
            setCanResend(true);
        }
    }, [isLocked]);
    const maskedEmail = sentTo ? sentTo.email : maskEmail(mailQuoteCustomers[0]?.Email);
    const maskedMobile = sentTo ? sentTo.mobile : maskMobile(mailQuoteCustomers[0]?.Mobile || mailQuoteCustomers[0]?.Phone);
    const handleChange = (value, idx) => {
        if (!/^[0-9]?$/.test(value) || isLocked || isExpired || loading)
            return;
        const newOtp = [...otp];
        newOtp[idx] = value;
        setOtp(newOtp);
        setError("");
        if (value && idx < OTP_LENGTH - 1) {
            inputsRef.current[idx + 1]?.focus();
        }
        // Auto-verify OTP when all digits are entered
        if (newOtp.every(digit => digit !== "")) {
            handleAutoVerify(newOtp.join(""));
        }
    };
    const handleKeyDown = (e, idx) => {
        const key = e.key;
        if (key === 'Backspace') {
            e.preventDefault();
            const newOtp = [...otp];
            // If current input has a value, clear it and keep focus
            if (newOtp[idx]) {
                newOtp[idx] = '';
                setOtp(newOtp);
                inputsRef.current[idx]?.focus();
            }
            else if (idx > 0) {
                // move to previous input and clear it
                inputsRef.current[idx - 1]?.focus();
                const prev = [...otp];
                prev[idx - 1] = '';
                setOtp(prev);
            }
            return;
        }
        if (key === 'ArrowLeft' && idx > 0) {
            e.preventDefault();
            inputsRef.current[idx - 1]?.focus();
            return;
        }
        if (key === 'ArrowRight' && idx < otp.length - 1) {
            e.preventDefault();
            inputsRef.current[idx + 1]?.focus();
            return;
        }
        // allow digits and navigation keys normally
    };
    console.log("arshin", isIndividual, yearly, PackageID);
    const handleAutoVerify = async (enteredOtp) => {
        setLoading(true);
        setError("");
        try {
            const response = await verifyOtp({ QuoteID: quoteId, otp: enteredOtp });
            if (response.success) {
                setOtpVerified(true);
                setApproved(true);
                setResult("OTP verified successfully!");
                // Call bulkApproveServicePrice API
                let matchedStateId = StateID || services[0]?.StateID;
                // if (mailQuoteCustomers && mailQuoteCustomers[0]?.State) {
                //   const customerState = mailQuoteCustomers[0].State.trim().toLowerCase();
                //   const found = states.find((s: { state_name: string; id: number }) => s.state_name.toLowerCase() === customerState);
                //   if (found) {
                //     matchedStateId = found.id;
                //   }
                // }
                const ServiceIDs = services.map(s => s.ServiceID);
                // Ensure we send matching key names expected by the server: packageId (camelCase)
                const payloadToSend = {
                    StateID: matchedStateId,
                    ServiceIDs,
                    isIndividual: typeof isIndividual !== 'undefined' ? isIndividual : null,
                    yearly: typeof yearly !== 'undefined' ? yearly : null,
                    packageId: typeof PackageID !== 'undefined' ? PackageID : null,
                    // The quote: an associate's quote is priced from the Associate Price.
                    QuoteID: Number(quoteId) || null,
                };
                console.log('Matched State ID:', matchedStateId, ServiceIDs);
                console.log('bulkApproveServicePrice Payload (object):', payloadToSend);
                console.log('bulkApproveServicePrice Payload (json):', JSON.stringify(payloadToSend));
                const bulkRes = await bulkApproveServicePrice(payloadToSend);
                console.log('bulkApproveServicePrice Response:', bulkRes);
                setBulkApproveData(withQuoteFallback(bulkRes, services));
            }
            else {
                handleVerifyFailure(response);
            }
        }
        catch {
            setError("Error verifying OTP");
        }
        setLoading(false);
    };
    useEffect(() => {
        let interval;
        if (timer > 0) {
            interval = setInterval(() => {
                setTimer((prev) => prev - 1);
            }, 1000);
        }
        else {
            setCanResend(true);
        }
        return () => {
            if (interval)
                clearInterval(interval);
        };
    }, [timer]);
    const handlePaste = (e) => {
        const paste = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
        if (paste.length === OTP_LENGTH) {
            setOtp(paste.split(""));
            setError("");
            inputsRef.current[5]?.focus();
        }
    };
    console.log('bulkApproveServicePrice response:', bulkApproveData);
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isLocked || isExpired || loading)
            return;
        if (otp.some(d => d === "")) {
            setError(`Please enter all ${OTP_LENGTH} digits`);
            return;
        }
        setLoading(true);
        setError("");
        setResult(null);
        try {
            const response = await verifyOtp({ QuoteID: quoteId, otp: otp.join("") });
            if (response.success) {
                setOtpVerified(true);
                setApproved(true);
                // localStorage.setItem('otp_verified', 'true');
                // localStorage.setItem('otp_approved', 'true');
                // Find the state id from mailQuoteCustomers[0]?.State
                let matchedStateId = services[0]?.StateID || 1;
                if (mailQuoteCustomers && mailQuoteCustomers[0]?.State) {
                    const customerState = mailQuoteCustomers[0].State.trim().toLowerCase();
                    const found = states.find((s) => s.state_name.toLowerCase() === customerState);
                    if (found) {
                        matchedStateId = found.id;
                    }
                }
                const ServiceIDs = services.map(s => s.ServiceID);
                // Ensure we send matching key names expected by the server: packageId (camelCase)
                const payloadToSend = {
                    StateID: matchedStateId,
                    ServiceIDs,
                    isIndividual: typeof isIndividual !== 'undefined' ? isIndividual : null,
                    yearly: typeof yearly !== 'undefined' ? yearly : null,
                    packageId: typeof PackageID !== 'undefined' ? PackageID : null,
                    // The quote: an associate's quote is priced from the Associate Price.
                    QuoteID: Number(quoteId) || null,
                };
                console.log('Matched State ID:', matchedStateId, ServiceIDs);
                // Add debugging logs to inspect the payload and response for bulkApproveServicePrice
                console.log('bulkApproveServicePrice Payload (object):', payloadToSend, services);
                console.log('bulkApproveServicePrice Payload (json):', JSON.stringify(payloadToSend));
                const bulkRes = await bulkApproveServicePrice(payloadToSend);
                console.log('bulkApproveServicePrice Response:', bulkRes);
                setBulkApproveData(withQuoteFallback(bulkRes, services));
                setResult((bulkRes && bulkRes.message) ? bulkRes.message : "OTP and bulk approval processed successfully!");
            }
            else {
                handleVerifyFailure(response);
            }
        }
        catch {
            setError("Error verifying OTP");
        }
        setLoading(false);
    };
    // On mount, if approved && otpVerified, do not reset state (persisted in localStorage)
    // But if user navigates away, clear the state
    useEffect(() => {
        // If not on this page, clear the localStorage flags
        return () => {
            localStorage.removeItem('otp_verified');
            localStorage.removeItem('otp_approved');
        };
    }, []);
    // Pay-only entry: load the payable prices exactly as a successful OTP
    // verification does, then show the payment step.
    useEffect(() => {
        if (!skipOtp)
            return;
        (async () => {
            setLoading(true);
            setError("");
            try {
                const payloadToSend = {
                    StateID: StateID || services[0]?.StateID,
                    ServiceIDs: services.map(s => s.ServiceID),
                    isIndividual: typeof isIndividual !== 'undefined' ? isIndividual : null,
                    yearly: typeof yearly !== 'undefined' ? yearly : null,
                    packageId: typeof PackageID !== 'undefined' ? PackageID : null,
                    // The quote: an associate's quote is priced from the Associate Price.
                    QuoteID: Number(quoteId) || null,
                };
                const bulkRes = await bulkApproveServicePrice(payloadToSend);
                setBulkApproveData(withQuoteFallback(bulkRes, services));
                setOtpVerified(true);
                setApproved(true);
            }
            catch {
                setError("Could not load payment details. Please try again.");
            }
            setLoading(false);
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [skipOtp]);
    // Calculate advance amount as 25% of the sum of all fees when bulkApproveData changes
    React.useEffect(() => {
        let items = [];
        if (bulkApproveData && Array.isArray(bulkApproveData)) {
            items = bulkApproveData;
        }
        else if (bulkApproveData && Array.isArray(bulkApproveData.data)) {
            items = bulkApproveData.data;
        }
        // Build correct payment payload from real data
        if (items.length > 0 && allocationResult && items.length === allocationResult.length) {
            const mappedServicePayment = allocationResult.map((s, idx) => {
                const item = items[idx] || {};
                const originalTotal = (parseFloat(item.ProfessionalFee) || 0) +
                    (parseFloat(item.ContractFee) || 0) +
                    (parseFloat(item.VendorFee) || 0) +
                    (parseFloat(item.GovernmentFee) || 0);
                const allocatedTotal = (s.AllocatedProfessionalFee || 0) +
                    (s.AllocatedContractFee || 0) +
                    (s.AllocatedVendorFee || 0) +
                    (s.AllocatedGovtFee || 0);
                const pendingAmount = Math.max(originalTotal - allocatedTotal, 0);
                return {
                    serviceId: s.ServiceID,
                    vendorFee: s.AllocatedVendorFee,
                    professionalFee: s.AllocatedProfessionalFee,
                    contractorFee: s.AllocatedContractFee,
                    govFee: s.AllocatedGovtFee,
                    gst: (item.GST) || 0,
                    pendingAmount
                };
            });
            setServicePayment(mappedServicePayment);
            console.log('Computed servicePayment for payment payload:', servicePayment);
        }
        else {
            setServicePayment([]);
        }
        // Always generate a unique txnid and set status
        // const txnid = `Q${quoteId}_${Date.now()}`;
        // const paymentPayload = {
        //   QuoteID: quoteId,
        //   totalAmount: Number(advanceAmount),
        //   govFee: Number(govFee),
        //   vendorFee: Number(vendorFee),
        //   contractorFee: Number(contractorFee),
        //   profFee: Number(profFee),
        //   txnid: txnid,
        //   status: "success",
        //   customer: {
        //     name: mailQuoteCustomers && mailQuoteCustomers[0]?.Name ? mailQuoteCustomers[0].Name : "John Doe",
        //     email: mailQuoteCustomers && mailQuoteCustomers[0]?.Email ? mailQuoteCustomers[0].Email : "john@example.com",
        //     phone: mailQuoteCustomers && mailQuoteCustomers[0]?.Phone ? mailQuoteCustomers[0].Phone : "9876543210"
        //   },
        //   servicePayment: servicePayment.map(sp => ({
        //     ...sp,
        //     vendorFee: Number(sp.vendorFee),
        //     professionalFee: Number(sp.professionalFee),
        //     contractorFee: Number(sp.contractorFee),
        //     govFee: Number(sp.govFee),
        //     gst: Number(sp.gst),
        //     pendingAmount: Number(sp.pendingAmount),
        //   }))
        // };
        if (items.length > 0) {
            // Charge exactly the advance saved on the quote (sum of its service
            // lines' AdvanceAmount). If it is 0, stop with an error instead of
            // calling "/initiate", which rejects totalAmount 0.
            const adv = computedAdvanceTotal;
            if (!(adv > 0)) {
                setError("No advance amount is set on this quote. Please contact us to update the quote.");
                return;
            }
            setAdvanceAmount(adv);
            try {
                const allocation = allocatePayment(items, adv);
                setAllocationResult(allocation);
                // Only call initiatePayment if allocation and servicePayment are available and non-empty
                setTimeout(() => {
                    let govFee = 0, vendorFee = 0, contractorFee = 0, profFee = 0;
                    let servicePayment = [];
                    if (allocation && items.length === allocation.length) {
                        servicePayment = allocation.map((s, idx) => {
                            const item = items[idx] || {};
                            const originalTotal = (parseFloat(item.ProfessionalFee) || 0) +
                                (parseFloat(item.ContractFee) || 0) +
                                (parseFloat(item.VendorFee) || 0) +
                                (parseFloat(item.GovernmentFee) || 0);
                            const allocatedTotal = (s.AllocatedProfessionalFee || 0) +
                                (s.AllocatedContractFee || 0) +
                                (s.AllocatedVendorFee || 0) +
                                (s.AllocatedGovtFee || 0);
                            const pendingAmount = Math.max(originalTotal - allocatedTotal, 0);
                            govFee += s.AllocatedGovtFee || 0;
                            vendorFee += s.AllocatedVendorFee || 0;
                            contractorFee += s.AllocatedContractFee || 0;
                            profFee += s.AllocatedProfessionalFee || 0;
                            return {
                                serviceId: s.ServiceID,
                                vendorFee: Number(s.AllocatedVendorFee) || 0,
                                professionalFee: Number(s.AllocatedProfessionalFee) || 0,
                                contractorFee: Number(s.AllocatedContractFee) || 0,
                                govFee: Number(s.AllocatedGovtFee) || 0,
                                gst: (item.GST) || 0,
                                pendingAmount: Number(pendingAmount) || 0
                            };
                        });
                    }
                    if (servicePayment.length === 0) {
                        // Prices and the advance split do not line up: say so instead of
                        // leaving the Pay button with nothing to send.
                        setError("The services on this quote do not match their prices. Please contact us to update the quote.");
                    }
                    if (servicePayment.length > 0) {
                        // If isIndividual is 0 and reccaringdata is present, use initiateAutoDebitMandate
                        if (isIndividual === 0 && reccaringdata && reccaringdata.startDate && reccaringdata.endDate && reccaringdata.frequency === "monthly") {
                            // Show payment method selection UI before calling initiateAutoDebitMandate
                            setShowPaymentMethodSelect(true);
                        }
                        else {
                            const txnid = `Q${quoteId}_${Date.now()}`;
                            const paymentPayload = {
                                QuoteID: quoteId || 0,
                                totalAmount: Number(adv) || 0,
                                govFee: Number(govFee) || 0,
                                vendorFee: Number(vendorFee) || 0,
                                contractorFee: Number(contractorFee) || 0,
                                profFee: Number(profFee) || 0,
                                txnid: txnid || "",
                                status: "success",
                                customer: {
                                    name: (mailQuoteCustomers && mailQuoteCustomers[0]?.Name) ? mailQuoteCustomers[0].Name : (quoteCustomer?.companyName || "John Doe"),
                                    email: (mailQuoteCustomers && mailQuoteCustomers[0]?.Email) ? mailQuoteCustomers[0].Email : (quoteCustomer?.email || "sravin@bizpole.in"),
                                    phone: (mailQuoteCustomers && mailQuoteCustomers[0]?.Phone) ? mailQuoteCustomers[0].Phone : (quoteCustomerPhone || "9876543210")
                                },
                                servicePayment
                            };
                            console.log('Payment Payload:', paymentPayload);
                            if (ismanual !== 1) {
                                lastPayloadRef.current = paymentPayload;
                                // The quote link may be open on several phones: if a checkout is
                                // already open (here or elsewhere), show "payment in progress"
                                // instead of opening another one (utils/paymentInProgress.js).
                                (async () => {
                                    if (ownHoldSecondsLeft(quoteId) > 0)
                                        return;
                                    const st = await fetchCheckoutStatus(quoteId);
                                    if (st.open) {
                                        hold.refresh();
                                        return;
                                    }
                                    runInitiate(paymentPayload);
                                })();
                            }
                            else {
                                console.log('ismanual is 1, skipping initiatePayment API call.');
                            }
                        }
                    }
                }, 0);
            }
            catch (e) {
                console.error('allocatePayment error:', e);
                setAllocationResult(null);
                setError("Could not work out the advance for this quote. Please contact us.");
            }
            console.log('Advance Amount (quote advance):', adv);
        }
        else if (bulkApproveData) {
            // The price lookup came back empty: nothing to pay against.
            setError("We could not load the prices for this quote. Please reload the page or contact us.");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bulkApproveData]);
    console.log("Allocation Result:", allocationResult);
    console.log("Payment URL:", paymentUrl);
    const [paymentLoading, setPaymentLoading] = useState(false);
    const paymentOpenedRef = useRef(false);
    const navigate = useNavigate();
    const location = useLocation();
    useEffect(() => {
        if (approved && paymentUrl && !paymentOpenedRef.current) {
            setPaymentLoading(true);
            window.open(paymentUrl, '_blank', 'noopener,noreferrer');
            paymentOpenedRef.current = true;
            hold.startedHere();
            setTimeout(() => {
                setPaymentLoading(false);
                // Redirect back to the saved-preview page (current location)
                navigate(location.pathname, { replace: true });
            }, 2000);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [approved, paymentUrl, navigate, location.pathname]);
    const handleResendOtp = async () => {
        setLoading(true);
        setError("");
        // Validate required fields
        const phoneNumber = mailQuoteCustomers[0]?.Phone || "+919947414953";
        const email = mailQuoteCustomers[0]?.Email || "sravin@bizpole.in";
        if (!phoneNumber || !email) {
            setError("Phone number and email are required to resend OTP.");
            setLoading(false);
            return;
        }
        try {
            const payload = {
                QuoteID: quoteId,
                phoneNumber,
                email,
                termsAccepted: 1, // Assuming terms are accepted for resending OTP
            };
            const response = await approveQuote(payload);
            if (response.success) {
                setResult("OTP resent successfully!");
                if (response.sentTo)
                    setSentTo(response.sentTo);
                setExpirySeconds(response.expiresInSeconds ?? OTP_VALID_SECONDS);
                if (typeof response.attemptsLeft === "number")
                    setAttemptsLeft(response.attemptsLeft);
                setOtp(Array(OTP_LENGTH).fill(""));
                setTimer(30); // Restart the timer
                setCanResend(false); // Disable Resend OTP until timer finishes
            }
            else {
                setError(response.message || "Failed to resend OTP");
            }
        }
        catch (err) {
            setError(err?.message || "Error resending OTP");
        }
        setLoading(false);
    };
    // Messages are popups, not red/amber text. An error stays in `error` (the
    // page logic reads it); closing its popup only hides it until it changes.
    const [errorDismissed, setErrorDismissed] = useState(null);
    useEffect(() => {
        if (!error)
            setErrorDismissed(null);
    }, [error]);
    // "Payment in progress" popup: on a guard refusal, and whenever a hold
    // starts here or someone else's checkout is found (also on page open).
    const [showWait, setShowWait] = useState(false);
    const holdActive = hold.holdLeft > 0 || hold.othersPaying;
    const prevHoldActiveRef = useRef(false);
    useEffect(() => {
        if (holdActive && !prevHoldActiveRef.current)
            setShowWait(true);
        prevHoldActiveRef.current = holdActive;
    }, [holdActive]);
    // OTP ran out while the OTP screen is open (a lockout message wins).
    const prevExpiryRef = useRef(expirySeconds);
    useEffect(() => {
        if (prevExpiryRef.current > 0 && expirySeconds <= 0 && !approved && !skipOtp)
            setError((prev) => prev || "OTP expired. Please request a new one.");
        prevExpiryRef.current = expirySeconds;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [expirySeconds]);
    const errorPopup = (title) => (<PaymentNoticeDialog open={!!error && error !== errorDismissed} tone="error" title={title} message={error} onClose={() => setErrorDismissed(error)}/>);
    if (skipOtp && !approved) {
        return (<div className="p-8 text-center text-gray-500">
        {errorPopup("Payment")}
        {error ? "Payment details are not available right now." : "Loading payment details..."}
      </div>);
    }
    // Show thank you message after OTP submission
    // Show payment method selection UI after OTP verification, before recurring mandate API call
    if (showPaymentMethodSelect && approved && isIndividual === 0 && reccaringdata && reccaringdata.startDate && reccaringdata.endDate && reccaringdata.frequency === "monthly") {
        function handlePaymentMethodSelect(method) {
            setSelectedPaymentMethod(method);
        }
        async function handleProceedWithRecurringMandate() {
            if (!selectedPaymentMethod)
                return;
            setShowPaymentMethodSelect(false);
            // Build recurringPayload and call initiateAutoDebitMandate
            let servicePayment = [];
            if (allocationResult && Array.isArray(allocationResult)) {
                servicePayment = allocationResult.map((s, idx) => {
                    const item = (bulkApproveData && Array.isArray(bulkApproveData)) ? bulkApproveData[idx] : {};
                    const originalTotal = (parseFloat(item?.ProfessionalFee) || 0) +
                        (parseFloat(item?.ContractFee) || 0) +
                        (parseFloat(item?.VendorFee) || 0) +
                        (parseFloat(item?.GovernmentFee) || 0);
                    const allocatedTotal = (s.AllocatedProfessionalFee || 0) +
                        (s.AllocatedContractFee || 0) +
                        (s.AllocatedVendorFee || 0) +
                        (s.AllocatedGovtFee || 0);
                    const pendingAmount = Math.max(originalTotal - allocatedTotal, 0);
                    return {
                        serviceId: s.ServiceID,
                        vendorFee: Number(s.AllocatedVendorFee) || 0,
                        professionalFee: Number(s.AllocatedProfessionalFee) || 0,
                        contractorFee: Number(s.AllocatedContractFee) || 0,
                        govFee: Number(s.AllocatedGovtFee) || 0,
                        gst: (item?.GST) || 0,
                        pendingAmount: Number(pendingAmount) || 0
                    };
                });
            }
            const recurringPayload = {
                QuoteID: quoteId || 0,
                amount: Number(computedAdvanceTotal) || 0,
                email: (mailQuoteCustomers && mailQuoteCustomers[0]?.Email) ? mailQuoteCustomers[0].Email : (quoteCustomer?.email || "john@example.com"),
                phone: (mailQuoteCustomers && mailQuoteCustomers[0]?.Phone) ? mailQuoteCustomers[0].Phone : (quoteCustomerPhone || "9876543210"),
                start_date: reccaringdata?.startDate || "",
                end_date: reccaringdata?.endDate || "",
                frequency: reccaringdata?.frequency || "monthly",
                upfront_presentment_amount: Number(computedAdvanceTotal) || 0,
                payment_modes: [selectedPaymentMethod],
                servicePayment
            };
            console.log('Recurring Payment Payload (with selected payment mode):', recurringPayload);
            try {
                const res = await initiateAutoDebitMandate(recurringPayload);
                console.log('initiateAutoDebitMandate result:', res);
                if (res && res.paymentUrl) {
                    setPaymentUrl(res.paymentUrl);
                }
                else {
                    setError('Payment URL missing in recurring response');
                }
            }
            catch {
                setError('Error initiating recurring mandate');
            }
        }
        return (<div className="min-h-screen flex items-center justify-center p-4 sm:p-10">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-yellow-200 to-yellow-400 p-8 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-full mb-4">
              <CreditCard className="w-12 h-12 text-white"/>
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Select Payment Method</h1>
            <p className="text-yellow-100 text-sm">Choose your preferred payment method for recurring payments</p>
          </div>
          <div className="p-8">
            <div className="mb-6">
              <div className="flex flex-col gap-4">
                <button className={`w-full py-3 px-6 rounded-xl border-2 ${selectedPaymentMethod === 'UPIAD' ? 'border-yellow-500 bg-yellow-100' : 'border-gray-200 bg-white'} font-semibold flex items-center justify-center transition-all`} onClick={() => handlePaymentMethodSelect('UPIAD')}>
                  <span className="mr-2">UPI</span>
                  {selectedPaymentMethod === 'UPIAD' && <CheckCircle className="w-5 h-5 text-yellow-500"/>}
                </button>
                <button className={`w-full py-3 px-6 rounded-xl border-2 ${selectedPaymentMethod === 'EN' ? 'border-yellow-500 bg-yellow-100' : 'border-gray-200 bg-white'} font-semibold flex items-center justify-center transition-all`} onClick={() => handlePaymentMethodSelect('EN')}>
                  <span className="mr-2">Net Banking</span>
                  {selectedPaymentMethod === 'EN' && <CheckCircle className="w-5 h-5 text-yellow-500"/>}
                </button>
                <button className={`w-full py-3 px-6 rounded-xl border-2 ${selectedPaymentMethod === 'SI' ? 'border-yellow-500 bg-yellow-100' : 'border-gray-200 bg-white'} font-semibold flex items-center justify-center transition-all`} onClick={() => handlePaymentMethodSelect('SI')}>
                  <span className="mr-2">Card Payment</span>
                  {selectedPaymentMethod === 'SI' && <CheckCircle className="w-5 h-5 text-yellow-500"/>}
                </button>
              </div>
            </div>
            <button className={`w-full bg-gradient-to-r from-yellow-300 to-yellow-400 hover:from-yellow-400 hover:to-yellow-500 text-black font-semibold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center justify-center ${!selectedPaymentMethod ? 'opacity-50 cursor-not-allowed' : ''}`} onClick={handleProceedWithRecurringMandate} disabled={!selectedPaymentMethod}>
              Proceed
              <ExternalLink className="w-4 h-4 ml-2"/>
            </button>
            {errorPopup("Payment")}
          </div>
        </div>
      </div>);
    }
    if (approved && ismanual !== 1) {
        const canPay = hold.holdLeft <= 0 && !checkingPayment && !alreadyPaid;
        function handleManualRedirect(event) {
            event.preventDefault();
            if (!canPay)
                return;
            if (paymentUrl && !paymentOpenedRef.current) {
                window.open(paymentUrl, '_blank', 'noopener,noreferrer');
                paymentOpenedRef.current = true;
                hold.startedHere();
            }
            else if (lastPayloadRef.current) {
                // A checkout was opened before (here or elsewhere), or the server
                // asked us to wait: ask the server again with a new checkout.
                runInitiate(lastPayloadRef.current, true);
            }
            else {
                // No payload yet: show a specific reason again (no advance, no
                // prices, mismatch); otherwise the payment set-up is still running.
                if (error)
                    setErrorDismissed(null);
                else
                    setError("Payment details are still loading. Please try again in a moment.");
            }
        }
        const inProgress = !alreadyPaid && (hold.holdLeft > 0 || hold.othersPaying || !!guardMessage);
        const payLabel = alreadyPaid
            ? "Payment received"
            : checkingPayment
                ? "Checking payment status…"
                : hold.holdLeft > 0
                    ? `Please wait ${fmtWait(hold.holdLeft)}`
                    : inProgress
                        ? "Check again"
                        : "Proceed to Payment";
        return (<div className="min-h-screen  flex items-center justify-center p-4 sm:p-10">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-yellow-200 to-yellow-400 p-8 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-full mb-4">
            <CheckCircle className="w-12 h-12 text-white"/>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">
            {skipOtp ? "Complete Your Payment" : "OTP Verified Successfully!"}
          </h1>
          <p className="text-green-100 text-sm">
            {skipOtp ? "Your quote is approved — pay the advance to confirm" : "Your identity has been confirmed"}
          </p>
        </div>

        {/* Content Section */}
        <div className="p-8">
          {/* Amount Display */}
          {/* <div className="text-center mb-8">
              <div className="bg-gradient-to-r from-yellow-100 to-yellow-100 rounded-2xl p-6 mb-6">
                <div className="flex items-center justify-center mb-3">
                  <CreditCard className="w-8 h-8 text-yellow-600 mr-2" />
                  <span className="text-lg font-semibold text-yellow-800">Advance Payment</span>
                </div>
                <div className="text-3xl font-bold text-yellow-900 mb-2">
                  ₹ {advanceAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </div>
                <div className="text-yellow-600 text-sm font-medium">25% of total amount</div>
              </div>
  
              <div className="bg-blue-50 border border-yellow-200 rounded-xl p-4 mb-6">
                <div className="flex items-center justify-center text-yellow-700">
                  <ExternalLink className="w-5 h-5 mr-2" />
                  <span className="font-medium">Secure payment page is ready</span>
                </div>
              </div>
            </div>*/}

          {/* Loading State */}
          {paymentLoading && (<div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 rounded-full mb-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-600"></div>
              </div>
              <div className="flex items-center justify-center text-indigo-700 mb-2">
                <Clock className="w-5 h-5 mr-2"/>
                <span className="font-semibold">Preparing secure checkout...</span>
              </div>
              <p className="text-gray-500 text-sm">Please wait while we set up your payment</p>
            </div>)}

          {/* Popups: already received / in progress (here or on another phone) / errors */}
          <PaymentNoticeDialog open={showAlreadyPaid} tone="paid" message={guardMessage || "A payment for this order has already been received. No new payment is needed."} note="Please don't pay again." onClose={() => setShowAlreadyPaid(false)}/>
          <PaymentNoticeDialog open={showWait && inProgress} tone="wait" title={hold.holdLeft > 0 ? "Payment in progress – check your UPI app" : "A payment for this order is already in progress"} message={guardMessage ||
                (hold.holdLeft > 0
                    ? "Approve the payment in your UPI / bank app. Please don't pay again."
                    : "Someone has started paying this order. Please don't pay again unless they couldn't complete it.")} note={hold.holdLeft > 0 ? `You can check again in ${fmtWait(hold.holdLeft)}.` : undefined} onClose={() => setShowWait(false)}/>
          {errorPopup("Payment")}

          {/* Action Buttons */}
          <div className="space-y-3">
            <button onClick={handleManualRedirect} disabled={!canPay} className="w-full disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none bg-gradient-to-r from-yellow-100 to-yellow-200 hover:from-yellow-300 hover:to-yellow-400 text-black font-semibold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center justify-center">
              <CreditCard className="w-5 h-5 mr-2"/>
              {payLabel}
              <ExternalLink className="w-4 h-4 ml-2"/>
            </button>

            {/* <button
              onClick={handlePaymentComplete}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 px-6 rounded-xl transition-all duration-200 flex items-center justify-center"
            >
              I've completed the payment
            </button> */}
          </div>

          {/* Security Note */}
          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-xl items-center">
            <div className="text-center">
              <div className="text-yellow-800 font-medium text-sm mb-1">🔒 Secure Payment</div>
              <div className="text-yellow-700 text-xs">
                Your payment is processed through our secure SSL-encrypted gateway
              </div>
            </div>
          </div>

          {/* Support */}
          <div className="mt-4 text-center">
            <p className="text-gray-500 text-xs">
              Need help? Contact our support team at{' '}
              <span className="text-indigo-600 font-medium">support@company.com</span>
            </p>
          </div>
        </div>
      </div>
    </div>);
    }
    if (approved && ismanual !== 0) {
        return (<div className="min-h-screen flex items-center justify-center p-4 sm:p-10">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-green-400 to-green-600 p-8 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-full mb-4">
            <CheckCircle className="w-12 h-12 text-white"/>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Thank You!</h1>
          <p className="text-green-100 text-sm">Your approval has been successfully submitted.</p>
        </div>
      </div>
    </div>);
    }
    return (<div className="min-h-screen flex items-center justify-center p-4 sm:p-10">
      <motion.div className="bg-white shadow-xl rounded-2xl p-6 sm:p-8 w-full max-w-sm sm:max-w-md flex flex-col items-center" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.4 }}>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2 text-center">OTP Verification</h2>

        {/* Errors are a popup; the result message stays inline */}
        {errorPopup("OTP verification")}
        {result && (<p className="text-green-500 text-sm text-center mt-2">{result}</p>)}

        <p className="text-center text-gray-600 leading-relaxed text-sm sm:text-base">
          We have sent a one time password to your{" "}
          {maskedEmail && maskedMobile ? "email and mobile number" : maskedMobile ? "mobile number" : "email"}
        </p>
        <div className="mt-2 flex flex-col items-center gap-1 text-sm sm:text-base">
          {maskedEmail && (<p className="text-gray-800">
              <span className="text-gray-500">Email: </span>
              <span className="font-semibold">{maskedEmail}</span>
            </p>)}
          {maskedMobile && (<p className="text-gray-800">
              <span className="text-gray-500">Mobile: </span>
              <span className="font-semibold">{maskedMobile}</span>
            </p>)}
        </div>

        {/* OTP inputs */}
        <div className="flex gap-2 sm:gap-3 mt-4 justify-center">
          {otp.map((digit, idx) => (<input key={idx} ref={el => { inputsRef.current[idx] = el || null; }} type="text" inputMode="numeric" maxLength={1} value={digit} onChange={e => handleChange(e.target.value, idx)} onKeyDown={(e) => handleKeyDown(e, idx)} onPaste={handlePaste} disabled={isLocked || isExpired} className="w-10 h-10 sm:w-14 sm:h-14 border-2 border-yellow-400 rounded-full text-center text-lg sm:text-xl font-semibold outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-100 transition-all disabled:bg-gray-100 disabled:border-gray-300 disabled:cursor-not-allowed" autoFocus={idx === 0}/>))}
        </div>

        {/* OTP validity / lockout */}
        <motion.p className="text-sm sm:text-base text-center mt-3" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 }}>
          {isLocked ? (<span className="text-gray-700 font-medium">
              Too many wrong attempts. Try again in <span className="font-mono">{formatMmSs(lockSeconds)}</span>
            </span>) : isExpired ? (<span className="text-gray-700 font-medium">OTP expired. Please request a new one.</span>) : (<span className="text-gray-600">
              OTP valid for <span className="font-mono font-semibold">{formatMmSs(expirySeconds)}</span>
            </span>)}
        </motion.p>
        {!isLocked && attemptsLeft < OTP_MAX_ATTEMPTS && (<p className="text-xs text-orange-500 text-center mt-1">
            {attemptsLeft} of {OTP_MAX_ATTEMPTS} attempts left
          </p>)}

        <p className="text-xs sm:text-sm text-gray-600 mt-2 text-center">
          Didn't receive the OTP?{" "}
          {isLocked ? (<span className="text-gray-400 font-semibold cursor-not-allowed">Resend OTP</span>) : canResend ? (<span className="text-yellow-500 font-semibold cursor-pointer hover:text-yellow-600 transition-colors" onClick={handleResendOtp}>
              Resend OTP
            </span>) : (<span className="text-gray-400 font-semibold">
              Resend in <span className="font-mono">{formatMmSs(timer)}</span>
            </span>)}
        </p>

        {loading && <div className="text-yellow-500 font-semibold mt-2 text-center">Verifying...</div>}

        <motion.div className="relative bg-yellow-400 rounded-full w-16 h-10 sm:w-20 sm:h-12 cursor-pointer shadow-lg transition-all duration-300 hover:shadow-xl flex items-center justify-center" onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)} onClick={handleSubmit} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.9 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <motion.div className="absolute top-1 left-1 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-md flex items-center justify-center" animate={{ x: isHovered ? 28 : 0 }} transition={{ type: "spring", damping: 15, stiffness: 200 }}>
            <motion.svg width={isHovered ? "16" : "14"} // Dynamically adjust width based on hover state
     height={isHovered ? "16" : "14"} // Dynamically adjust height based on hover state
     viewBox="0 0 24 24" fill="none" animate={{ rotate: isHovered ? 0 : 0 }} transition={{ duration: 0.3 }}>
              <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </motion.svg>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>);
};
export default Otppage;
