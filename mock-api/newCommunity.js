/**
 * New communities sent by Protein Ambassadors. Shared by communityApi.js (the
 * demo server) and src/api/browserApi.js (the in-browser stand-in).
 *
 * The request is { type: "community", action: "create", payload } with the
 * same details and rules an ambassador edits later. On approval the community
 * is added to `published`, which the website reads, and to the ambassador's
 * own communities.
 */

// Communities the website or the admin panel already has.
const BUILT_IN = [
  "build-muscle", "weight-management", "family-nutrition", "women-protein", "womens-health", "vizag-protein", "kids-nutrition",
  "vegetarian-protein", "egg-dairy", "healthy-living-50",
];

const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
const str = (v, max) => String(v ?? "").trim().slice(0, max);
const list = (v, count, max) => (Array.isArray(v) ? v : []).map((x) => str(x, max)).filter(Boolean).slice(0, count);
const phone10 = (v) => String(v ?? "").replace(/\D/g, "").slice(-10);
const isOpen = (r) => ["pending", "changes_requested"].includes(r.status);

/** "Office Lunch Community" -> "office-lunch" */
const slugOf = (title) =>
  title.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").replace(/-community$/, "").slice(0, 60);

/** Checks the details and rules of a new community. Returns { id, title, payload }. */
export function checkNewCommunity(db, b, requestId = "") {
  const p = b || {};
  const payload = {
    title: str(p.title, 80), shortTitle: str(p.shortTitle, 40), category: str(p.category, 40), goal: str(p.goal, 40),
    description: str(p.description, 180), about: str(p.about, 800), benefits: list(p.benefits, 8, 60),
    welcomeMessage: str(p.welcomeMessage, 300), rules: list(p.rules, 12, 200),
  };
  if (payload.title.length < 4 || !payload.shortTitle || !payload.category || !payload.goal || !payload.description || !payload.about) {
    fail(400, "Fill in all the community details.");
  }
  if (payload.benefits.length < 2) fail(400, "List at least 2 things members get.");
  if (payload.rules.length < 3) fail(400, "Add at least 3 rules.");
  const id = slugOf(payload.title) || `community-${Date.now().toString(36)}`;
  const taken =
    BUILT_IN.includes(id) ||
    Boolean(db.published[id]) ||
    (db.ambassadors || []).some((a) => a.communities.some((c) => c.id === id)) ||
    db.requests.some((r) => r.type === "community" && r.id !== requestId && r.communityId === id && isOpen(r));
  if (taken) fail(409, "A community with this name already exists or is waiting for approval. Choose another name.");
  return { id, title: payload.title, payload };
}

/** Puts an approved new community live and gives it to the ambassador who sent it. */
export function publishNewCommunity(db, req, emptyPublished) {
  const { id, title, payload } = checkNewCommunity(db, req.payload, req.id);
  const phone = phone10(req.leader.phone);
  const ambassador = (db.ambassadors || []).find((a) => a.id === req.leader.id || (phone && a.phone === phone));
  if (ambassador && !ambassador.active) fail(409, `${req.leader.name} is no longer a Protein Ambassador, so this community can't be approved.`);
  const at = new Date().toISOString();
  const { rules, ...profile } = payload;
  // Public data: the ambassador's name only, never the phone number.
  db.published[id] = {
    ...emptyPublished(), profile, rules, updatedAt: at,
    community: { id, leader: { name: req.leader.name }, membersCount: 1, createdAt: at, requestId: req.id },
  };
  if (ambassador) {
    ambassador.communities = [...ambassador.communities, { id, title, category: profile.category, description: profile.description, membersCount: 1 }];
    ambassador.updatedAt = at;
  }
}
