// Public API calls behind the customer service-form link (/serviceformlink/:serviceId).
// Same endpoints the CRM copy of this page uses; all four are public on the
// server (authMiddleware publicRoutes), so no customer or staff login is needed.
import { compressFileForUpload } from "./compressFile";

const apiUrl = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

async function postJson(endpoint, body) {
  const res = await fetch(`${apiUrl}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (data.success === false || !res.ok) {
    const err = new Error(data.message || "Request failed");
    err.data = data;
    err.status = res.status;
    throw err;
  }
  return data;
}

/**
 * Forms mapped to a service. With companyId the server also returns the
 * company's constitution, so the page can keep only the forms that apply.
 */
export async function getServiceFormFullMapping(serviceId, companyId) {
  const body = { serviceId };
  if (companyId) body.CompanyID = companyId;
  const res = await postJson("/getServiceFormFullMapping", body);
  if (!companyId) return res && res.data ? res.data : [];
  return {
    data: res && res.data ? res.data : [],
    constitution: (res && res.constitution) || null,
  };
}

/** Saved answers of one service form, with each cell's review status. */
export async function getServiceFormState(keys) {
  const res = await postJson("/service-form-state", keys);
  return {
    hasSubmission: Boolean(res?.hasSubmission),
    repetitions: res?.repetitions || {},
    cells: Array.isArray(res?.cells) ? res.cells : [],
  };
}

/**
 * First submit creates the answers; later ones update only the editable
 * (rejected / never-filled) cells. Throws with the server message — a 409
 * means a locked cell was sent, so reload the state.
 */
export function submitServiceForm(payload) {
  return postJson("/service-form-submit", payload);
}

/**
 * Upload one file and resolve with its URL. Uses the public upload endpoint
 * (same Azure container as the CRM's /storage/upload-files, which needs a
 * staff login a customer doesn't have). Images over 1 MB are compressed first.
 */
export async function uploadFileToServer(file, onProgress) {
  if (!file) throw new Error("No file provided for upload");
  const compressed = await compressFileForUpload(file);
  const form = new FormData();
  form.append("file", compressed);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${apiUrl}/storage/upload-vercel-blob`);
    if (onProgress && xhr.upload) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
    }
    xhr.onload = () => {
      let res;
      try {
        res = JSON.parse(xhr.responseText);
      } catch {
        reject(new Error("Invalid response from upload server"));
        return;
      }
      if (xhr.status < 200 || xhr.status >= 300 || !res.success || !res.data?.url) {
        reject(new Error(res.message || "Upload failed"));
        return;
      }
      onProgress?.(100);
      resolve(res.data.url);
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(form);
  });
}
