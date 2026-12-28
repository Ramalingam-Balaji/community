/**
 * Shared demo "Community API" for the leader dashboard, the admin panel and
 * the website. It stands in for the real backend until it exists.
 *
 * The leader dashboard's dev server serves it at http://localhost:3200/api
 * (see vite.config.js). Run `npm run api` to serve it alone on port 3300.
 * Data is kept in mock-api/db.json (created from seed.json on first run).
 *
 * Flow: a leader sends a change request -> an admin approves, rejects or asks
 * for changes -> an approved change is applied to `published`, which is the
 * only data the website reads. Nothing a leader sends is public before that.
 *
 *   GET   /api/health
 *   GET   /api/requests?communityId=&status=&leaderId=
 *   POST  /api/requests                 leader sends a change
 *   PATCH /api/requests/:id             leader edits a pending / "changes requested" one
 *   POST  /api/requests/:id/withdraw    leader withdraws a pending one
 *   POST  /api/requests/:id/review      admin: { decision: approve | reject | changes, note, reviewer }
 *   GET   /api/published                approved content of every community
 *   GET   /api/published/:communityId   approved content of one community
 *
 * A new community is sent as { type: "community", action: "create" }: see newCommunity.js.
 * Protein Ambassador applications, sign-in and referrals: see ambassadors.js.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleAmbassadors } from "./ambassadors.js";
import { checkNewCommunity, publishNewCommunity } from "./newCommunity.js";

const here = path.dirname(fileURLToPath(import.meta.url));
// COMMUNITY_API_DB lets a second copy (e.g. for tests) use its own file.
const DB_FILE = process.env.COMMUNITY_API_DB || path.join(here, "db.json");
const SEED_FILE = path.join(here, "seed.json");
const MAX_BODY = 200 * 1024;

export const REQUEST_TYPES = {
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

function readDb() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    const seed = JSON.parse(fs.readFileSync(SEED_FILE, "utf8"));
    writeDb(seed);
    return seed;
  }
}

function writeDb(db) {
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

const emptyPublished = () => ({ profile: null, rules: null, posts: [], challenges: [], events: [], members: { removed: [], roles: {} }, updatedAt: null });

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

const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error("Request too large"), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch {
        reject(Object.assign(new Error("Invalid JSON"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });

const str = (v, max) => String(v ?? "").trim().slice(0, max);

/** Connect-style middleware. Mount it at /api. */
export function communityApi() {
  return async (req, res, next) => {
    const url = new URL(req.url, "http://localhost");
    const parts = url.pathname.replace(/^\/+|\/+$/g, "").split("/");
    // Accept both /api/... (standalone) and /... (mounted at /api).
    if (parts[0] === "api") parts.shift();

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") return send(res, 204, {});

    try {
      // Read the body first: nothing may change the file between reading and saving it.
      const body = ["POST", "PATCH"].includes(req.method) ? await readBody(req) : {};
      const db = readDb();
      const [root, id, sub] = parts;

      if (root === "health") return send(res, 200, { ok: true, at: now() });

      if (root === "published" && req.method === "GET") {
        if (id) return send(res, 200, db.published[id] || emptyPublished());
        return send(res, 200, db.published);
      }

      const handled = handleAmbassadors({ db, method: req.method, parts, query: Object.fromEntries(url.searchParams), body });
      if (handled) {
        const [status, body, changed] = handled;
        if (changed) writeDb(db);
        return send(res, status, body);
      }

      if (root === "requests") {
        if (!id && req.method === "GET") {
          const { communityId, status, leaderId } = Object.fromEntries(url.searchParams);
          const list = db.requests.filter(
            (r) => (!communityId || r.communityId === communityId) && (!status || r.status === status) && (!leaderId || r.leader?.id === leaderId)
          );
          return send(res, 200, list);
        }

        if (!id && req.method === "POST") {
          const b = body;
          if (!REQUEST_TYPES[b.type]?.includes(b.action)) return send(res, 400, { error: "Unknown change type" });
          const created = b.type === "community" ? checkNewCommunity(db, b.payload) : null;
          if (!(created || b.communityId) || !b.leader?.id) return send(res, 400, { error: "communityId and leader are required" });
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
          return send(res, 201, record);
        }

        const record = db.requests.find((r) => r.id === id);
        if (!record) return send(res, 404, { error: "Request not found" });

        if (!sub && req.method === "GET") return send(res, 200, record);

        if (!sub && req.method === "PATCH") {
          if (!["pending", "changes_requested"].includes(record.status)) return send(res, 409, { error: "Only pending requests can be edited" });
          const b = body;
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
          return send(res, 200, record);
        }

        if (sub === "withdraw" && req.method === "POST") {
          if (!["pending", "changes_requested"].includes(record.status)) return send(res, 409, { error: "Only pending requests can be withdrawn" });
          const at = now();
          record.status = "withdrawn";
          record.updatedAt = at;
          record.history.push({ status: "withdrawn", at, by: record.leader.name });
          writeDb(db);
          return send(res, 200, record);
        }

        if (sub === "review" && req.method === "POST") {
          if (record.status !== "pending") return send(res, 409, { error: "This request is not waiting for review" });
          const b = body;
          const status = { approve: "approved", reject: "rejected", changes: "changes_requested" }[b.decision];
          if (!status) return send(res, 400, { error: "decision must be approve, reject or changes" });
          if (status !== "approved" && !str(b.note, 500)) return send(res, 400, { error: "Add a note for the ambassador" });
          const at = now();
          record.status = status;
          record.adminNote = str(b.note, 500);
          record.reviewedAt = at;
          record.reviewedBy = str(b.reviewer, 80) || "Admin";
          record.updatedAt = at;
          record.history.push({ status, at, by: record.reviewedBy, note: record.adminNote });
          if (status === "approved") applyRequest(db, record);
          writeDb(db);
          return send(res, 200, record);
        }
      }

      return next ? next() : send(res, 404, { error: "Not found" });
    } catch (err) {
      return send(res, err.status || 500, { error: err.message || "Server error" });
    }
  };
}
