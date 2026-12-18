/**
 * APIs behind the customer quote proposal page (/quotes/saved-preview/:encrypted).
 *
 * PORT of the admin calls used by Bizpole-One-Client's QuoteSavedPreview
 * (api/quotes/quotesApi getQuoteById, api/quotePreviewApi, api/verifyOtpApi,
 * api/priceApi, api/franchiseeApi, api/proposalStatsApi,
 * api/serviceMasterExtrasApi, api/servicecontentApi).
 *
 * Every endpoint here is public on the server (the quote link works without a
 * login), so this uses its own axios client: it still sends the customer's
 * token when there is one, but a 401 here must not log the customer out the
 * way axiosInstance does.
 */
import axios from "axios";
import CryptoJS from "crypto-js";

const client = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL });

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token") || localStorage.getItem("partnerToken");
  if (token) config.headers["Authorization"] = `Bearer ${token}`;
  return config;
});

// Same behaviour as admin's TokenAuth: a `success: false` body becomes an
// Error carrying the server's message, with the body on `err.data`.
const unwrap = async (request) => {
  let data;
  try {
    ({ data } = await request);
  } catch (err) {
    data = err?.response?.data;
    if (!data) throw err;
  }
  if (data && data.success === false) {
    const err = new Error(data.message || "API returned success: false");
    err.data = data;
    throw err;
  }
  return data;
};

// ── Payload obfuscation (matches the server's middleware/payloadCrypto.js) ────
const PAYLOAD_SECRET = import.meta.env.VITE_PAYLOAD_SECRET || "bz7#Lq2!pV9xKe4$Rw8mTj3@Hs6";

const encryptPayload = (payload) => ({
  enc: CryptoJS.AES.encrypt(JSON.stringify(payload), PAYLOAD_SECRET).toString(),
});

// Plain responses (e.g. an error before the server's decrypt step) pass through.
const decryptPayload = (body) =>
  typeof body?.enc === "string"
    ? JSON.parse(CryptoJS.AES.decrypt(body.enc, PAYLOAD_SECRET).toString(CryptoJS.enc.Utf8))
    : body;

// ── Quote ─────────────────────────────────────────────────────────────────────
// GET /getQuoteById/:id → the quote record (`data`)
export async function getQuoteById(quoteId) {
  const res = await unwrap(client.get(`/getQuoteById/${quoteId}`));
  return res?.data;
}

// GET /franchisee/:id → franchisee details, or null
export async function fetchFranchiseeById(franchiseeId) {
  try {
    const { data } = await client.get(`/franchisee/${franchiseeId}`);
    return data?.data ?? null;
  } catch {
    return null;
  }
}

// POST /send-otp — approve the quote; sends the approval OTP.
// Resolves { success, message, sentTo: { email, mobile }, expiresInSeconds, attemptsLeft }
export async function approveQuote(payload) {
  return unwrap(client.post("/send-otp", payload));
}

// POST /quote-customer-response — Decline (status 2) / Request modification (status 4)
export async function statusQuote(payload) {
  return unwrap(client.post("/quote-customer-response", payload));
}

// POST /verify-otp — a wrong OTP resolves with success:false (+ attemptsLeft /
// lockedForSeconds), it does not throw.
export async function verifyOtp(payload) {
  try {
    const { data } = await client.post("/verify-otp", payload);
    return data;
  } catch (err) {
    if (err?.response?.data) return err.response.data;
    throw err;
  }
}

// ── Payment ───────────────────────────────────────────────────────────────────
// POST /service-price-currency/bulk → price-master rows for the quote's services
export async function bulkApproveServicePrice(payload) {
  const { data } = await client.post("/service-price-currency/bulk", encryptPayload(payload));
  return decryptPayload(data)?.data;
}

// POST /initiate → { paymentUrl }
export async function initiatePayment(payload) {
  try {
    const { data } = await client.post("/initiate", encryptPayload(payload));
    return decryptPayload(data);
  } catch (err) {
    if (err?.response?.data) return decryptPayload(err.response.data);
    throw err;
  }
}

// POST /initiate-auto-debit-mandate → { paymentUrl }
export async function initiateAutoDebitMandate(payload) {
  try {
    const { data } = await client.post("/initiate-auto-debit-mandate", payload);
    return data;
  } catch (err) {
    if (err?.response?.data) return err.response.data;
    throw err;
  }
}

// ── Proposal content ──────────────────────────────────────────────────────────
// GET /proposal-cover-stats → live counts for the cover / reach pages
export async function getProposalCoverStats() {
  try {
    return (await unwrap(client.get("/proposal-cover-stats"))) || { success: false };
  } catch {
    return { success: false };
  }
}

// GET /service-master-extras/:id → Service Master content for a service's pages
export async function getServiceMasterExtras(serviceId) {
  return (await unwrap(client.get(`/service-master-extras/${serviceId}`))) || { success: false };
}

// GET /getTermsByService/:id → terms & conditions of a service
export async function getTermsByService(serviceId) {
  return (await unwrap(client.get(`/getTermsByService/${serviceId}`))) || {};
}
