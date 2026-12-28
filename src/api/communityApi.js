// Client for the Community API (change requests + published content).
// No VITE_COMMUNITY_API_URL: demo mode. Everything runs in the browser
//   (src/api/browserApi.js, saved in localStorage), so the app works as a
//   static site with no server, e.g. on Vercel.
// VITE_COMMUNITY_API_URL set: talks to that server, e.g. the shared demo API
//   at http://localhost:3200/api (see README) or the real backend.
import { browserApi } from "./browserApi";

const SERVER_URL = (import.meta.env.VITE_COMMUNITY_API_URL || "").trim();
const BASE = SERVER_URL.replace(/\/$/, "");

/** True when there is no backend and the browser stands in for it. */
export const DEMO_MODE = !SERVER_URL;

async function call(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the Community API. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const serverApi = {
  demo: false,
  health: () => call("/health"),
  listRequests: (query = {}) => {
    const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v)).toString();
    return call(`/requests${qs ? `?${qs}` : ""}`);
  },
  createRequest: (body) => call("/requests", { method: "POST", body }),
  editRequest: (id, body) => call(`/requests/${id}`, { method: "PATCH", body }),
  withdrawRequest: (id) => call(`/requests/${id}/withdraw`, { method: "POST", body: {} }),
  published: (communityId) => call(`/published/${encodeURIComponent(communityId)}`),
  findAmbassador: async (phone) => (await call(`/ambassadors?phone=${encodeURIComponent(phone)}`))[0] || null,
};

export const api = DEMO_MODE ? browserApi : serverApi;
