import { api } from "../apiFetch.js";

/** Public marketing video sources, normalized by the backend. */
export async function fetchMarketingVideos() {
  const res = await api.get("/api/v1/content/videos");
  return res.videos || {};
}

// Super Admin content management.
export async function fetchVideoSettings() {
  const res = await api.get("/api/v1/content/videos/settings", { auth: true });
  return res.settings;
}

export async function saveVideoSlot(slot, payload) {
  const res = await api.patch(
    "/api/v1/content/videos",
    { slot, ...payload },
    { auth: true },
  );
  return res.settings;
}

export async function createVideoUploadUrl(payload) {
  return api.post("/api/v1/content/videos/upload-url", payload, { auth: true });
}

export async function confirmVideoUpload(slot, payload) {
  const res = await api.post(
    `/api/v1/content/videos/${slot}/confirm`,
    payload,
    { auth: true },
  );
  return res.settings;
}

export async function deleteVideoUpload(slot) {
  const res = await api.delete(`/api/v1/content/videos/${slot}/upload`, {
    auth: true,
  });
  return res.settings;
}
