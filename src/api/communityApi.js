// Client for the Community API (change requests + published content).
// Demo: served by this app's dev server at /api (mock-api/communityApi.js).
// Live: set VITE_COMMUNITY_API_URL to the backend's base URL.
const BASE = (import.meta.env.VITE_COMMUNITY_API_URL || "/api").replace(/\/$/, "");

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

export const api = {
  health: () => call("/health"),
  listRequests: (query = {}) => {
    const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v)).toString();
    return call(`/requests${qs ? `?${qs}` : ""}`);
  },
  createRequest: (body) => call("/requests", { method: "POST", body }),
  editRequest: (id, body) => call(`/requests/${id}`, { method: "PATCH", body }),
  withdrawRequest: (id) => call(`/requests/${id}/withdraw`, { method: "POST", body: {} }),
  published: (communityId) => call(`/published/${encodeURIComponent(communityId)}`),
};
