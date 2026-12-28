// In-browser stand-in for the Community API, used when no backend is configured
// (VITE_COMMUNITY_API_URL unset), e.g. a static deploy for showing the UI flow.
// Same rules as mock-api/communityApi.js, but the data lives in this browser's
// localStorage and starts from mock-api/seed.json. Keep the two in step.
import seed from "../../mock-api/seed.json";
import { checkNewCommunity, publishNewCommunity } from "../../mock-api/newCommunity.js";

const KEY = "pc_leader_demo_api_v1";
const REQUEST_TYPES = {
  community: ["create"],
  profile: ["update"],
  rules: ["update"],
  post: ["create", "update", "delete"],
  challenge: ["create", "update", "delete"],
  event: ["create", "update", "delete"],
  member: ["remove", "role"],
};

const now = () => new Date().toISOString();
let seq = 0;
const newId = (p) => `${p}_${Date.now().toString(36)}${(seq++).toString(36)}`;
const clone = (v) => JSON.parse(JSON.stringify(v));
const str = (v, max) => String(v ?? "").trim().slice(0, max);
const emptyPublished = () => ({ profile: null, rules: null, posts: [], challenges: [], events: [], members: { removed: [], roles: {} }, updatedAt: null });

function readDb() {
  try {
    const db = JSON.parse(localStorage.getItem(KEY));
    if (db?.requests && db?.published) return db;
  } catch {
    /* fall through to the seed */
  }
  return clone(seed);
}
const writeDb = (db) => localStorage.setItem(KEY, JSON.stringify(db));

// A short pause so loading states look like a real network call.
const reply = (value) => new Promise((resolve) => setTimeout(() => resolve(clone(value)), 150));
const fail = (message) => new Promise((_, reject) => setTimeout(() => reject(new Error(message)), 150));

/** Applies an approved request to the community's published content. */
function applyRequest(db, req) {
  if (req.type === "community") return publishNewCommunity(db, req, emptyPublished);
  const pub = (db.published[req.communityId] ||= emptyPublished());
  const p = req.payload || {};
  const listKey = { post: "posts", challenge: "challenges", event: "events" }[req.type];
  const stamp = { approvedAt: now(), requestId: req.id };

  if (req.type === "profile") pub.profile = { ...(pub.profile || {}), ...p };
  else if (req.type === "rules") pub.rules = Array.isArray(p.rules) ? p.rules : [];
  else if (req.type === "member") {
    if (req.action === "remove") pub.members.removed = [...new Set([...pub.members.removed, p.memberId])];
    if (req.action === "role") pub.members.roles[p.memberId] = p.role;
  } else if (listKey) {
    const list = pub[listKey];
    if (req.action === "create") {
      list.unshift({ ...p, id: req.targetId || newId(req.type), communityId: req.communityId, leader: req.leader, ...stamp, createdAt: stamp.approvedAt });
    } else if (req.action === "update") {
      const i = list.findIndex((x) => x.id === req.targetId);
      if (i >= 0) list[i] = { ...list[i], ...p, ...stamp, updatedAt: stamp.approvedAt };
    } else if (req.action === "delete") {
      pub[listKey] = list.filter((x) => x.id !== req.targetId);
    }
  }
  pub.updatedAt = now();
}

export const browserApi = {
  demo: true,

  health: () => reply({ ok: true, at: now() }),

  listRequests: ({ communityId, status, leaderId } = {}) =>
    reply(readDb().requests.filter((r) => (!communityId || r.communityId === communityId) && (!status || r.status === status) && (!leaderId || r.leader?.id === leaderId))),

  createRequest: async (b) => {
    if (!REQUEST_TYPES[b.type]?.includes(b.action)) return fail("Unknown change type");
    const db = readDb();
    const created = b.type === "community" ? checkNewCommunity(db, b.payload) : null;
    if (!(created || b.communityId) || !b.leader?.id) return fail("communityId and leader are required");
    const at = now();
    const record = {
      id: newId("req"),
      communityId: created?.id || str(b.communityId, 80),
      communityName: created?.title || str(b.communityName, 120),
      type: b.type,
      action: b.action,
      targetId: str(b.targetId, 80) || (b.action === "create" ? newId(b.type) : ""),
      summary: str(b.summary, 200),
      payload: created?.payload || b.payload || {},
      before: b.before ?? null,
      leader: { id: str(b.leader.id, 40), name: str(b.leader.name, 80), ...(created && { phone: str(b.leader.phone, 20) }) },
      note: str(b.note, 500),
      status: "pending",
      adminNote: "",
      createdAt: at,
      updatedAt: at,
      reviewedAt: null,
      reviewedBy: "",
      history: [{ status: "pending", at, by: str(b.leader.name, 80) }],
    };
    db.requests.unshift(record);
    writeDb(db);
    return reply(record);
  },

  editRequest: async (id, b) => {
    const db = readDb();
    const record = db.requests.find((r) => r.id === id);
    if (!record) return fail("Request not found");
    if (!["pending", "changes_requested"].includes(record.status)) return fail("Only pending requests can be edited");
    const at = now();
    if (b.payload && record.type === "community") {
      const { id: communityId, title: communityName, payload } = checkNewCommunity(db, b.payload, record.id);
      Object.assign(record, { communityId, communityName, payload });
    } else if (b.payload) record.payload = b.payload;
    if (b.summary) record.summary = str(b.summary, 200);
    if (b.note != null) record.note = str(b.note, 500);
    record.status = "pending";
    record.updatedAt = at;
    record.history.push({ status: "pending", at, by: record.leader.name, note: "Edited and sent again" });
    writeDb(db);
    return reply(record);
  },

  withdrawRequest: (id) => {
    const db = readDb();
    const record = db.requests.find((r) => r.id === id);
    if (!record) return fail("Request not found");
    if (!["pending", "changes_requested"].includes(record.status)) return fail("Only pending requests can be withdrawn");
    const at = now();
    record.status = "withdrawn";
    record.updatedAt = at;
    record.history.push({ status: "withdrawn", at, by: record.leader.name });
    writeDb(db);
    return reply(record);
  },

  /** Demo only: plays the admin's part (in production the admin panel does this). */
  reviewRequest: async (id, { decision, note = "", reviewer = "EatProtein Admin (demo)" }) => {
    const db = readDb();
    const record = db.requests.find((r) => r.id === id);
    if (!record) return fail("Request not found");
    if (record.status !== "pending") return fail("This request is not waiting for review");
    const status = { approve: "approved", reject: "rejected", changes: "changes_requested" }[decision];
    if (!status) return fail("decision must be approve, reject or changes");
    if (status !== "approved" && !str(note, 500)) return fail("Add a note for the ambassador");
    const at = now();
    record.status = status;
    record.adminNote = str(note, 500);
    record.reviewedAt = at;
    record.reviewedBy = reviewer;
    record.updatedAt = at;
    record.history.push({ status, at, by: reviewer, note: record.adminNote });
    if (status === "approved") applyRequest(db, record);
    writeDb(db);
    return reply(record);
  },

  published: (communityId) => reply(readDb().published[communityId] || emptyPublished()),

  // Applications are approved in the admin panel, which this stand-in cannot reach.
  findAmbassador: () => reply(null),

  /** Demo only: back to the seed requests and published content. */
  reset: () => {
    localStorage.removeItem(KEY);
    return reply({ ok: true });
  },
};
