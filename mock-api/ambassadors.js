/**
 * Protein Ambassador part of the demo Community API.
 *
 * A Protein Club member applies on the website -> the admin panel approves or
 * rejects -> approval creates the ambassador record, which is what lets that
 * mobile number sign in to the ambassador dashboard.
 *
 *   POST  /api/applications               website: { uid, phone, name, city, ... }
 *   GET   /api/applications               admin: every application, newest first
 *   POST  /api/applications/:id/review    admin: { decision: approve | reject, note, reviewer, level, communities }
 *   GET   /api/ambassadors                admin: every ambassador
 *   GET   /api/ambassadors?phone=         dashboard sign-in (active or not)
 *   GET   /api/ambassadors/status?uid=&phone=   website: { application, ambassador } of one member
 *   POST  /api/ambassadors                admin: add or update one, matched by phone
 *   PATCH /api/ambassadors/:id            website: { coins, streak }
 *   POST  /api/referrals                  website: { code, uid, name, city } when an invited person joins
 *   GET   /api/referrals?code=            dashboard
 *
 * There is no sign-in on this demo API. The real one must check that the
 * caller is that member, that ambassador or an admin.
 */
const FIRST_NUMBER = 10428;
export const LEVEL_TITLES = { leader: "Protein Ambassador", senior: "Senior Protein Ambassador", champion: "City Protein Champion" };

const now = () => new Date().toISOString();
const str = (v, max) => String(v ?? "").trim().slice(0, max);
const count = (v) => Math.max(0, Math.round(Number(v) || 0));
/** Last 10 digits, so "+91 98765 43210" and "9876543210" are the same person. */
const phone10 = (v) => String(v ?? "").replace(/\D/g, "").slice(-10);
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};

function nextCode(db) {
  const used = [...db.applications.map((a) => a.id), ...db.ambassadors.map((a) => a.code)].map((id) => Number(String(id).replace("EPA-", "")) || 0);
  return `EPA-${Math.max(FIRST_NUMBER - 1, ...used) + 1}`;
}

const cleanCommunities = (list) =>
  (Array.isArray(list) ? list : [])
    .filter((c) => c?.id)
    .slice(0, 20)
    .map((c) => ({ id: str(c.id, 80), title: str(c.title, 120), category: str(c.category, 60), description: str(c.description, 300), membersCount: count(c.membersCount) }));

function apply(db, b) {
  const phone = phone10(b.phone);
  const a = {
    uid: str(b.uid, 80),
    phone,
    name: str(b.name, 80),
    email: str(b.email, 160),
    city: str(b.city, 80),
    occupation: str(b.occupation, 80),
    experience: str(b.experience, 80),
    interests: (Array.isArray(b.interests) ? b.interests : []).map((x) => str(x, 60)).filter(Boolean),
    plan: str(b.plan, 1000),
    why: str(b.why, 1000),
  };
  if (!a.uid || !/^[6-9]\d{9}$/.test(phone) || a.name.length < 2 || !a.city) fail(400, "Name, mobile number and city are required.");
  if (!a.occupation || !a.experience || !a.plan || !a.why) fail(400, "Please fill in all the ambassador details.");
  if (a.interests.length < 1 || a.interests.length > 3) fail(400, "Select 1 to 3 areas of interest.");
  const mine = (x) => x.uid === a.uid || x.phone === phone;
  if (db.ambassadors.some((x) => x.active && mine(x))) fail(409, "You are already a Protein Ambassador.");
  if (db.applications.some((x) => x.status === "pending" && mine(x))) fail(409, "You already have an application under review.");
  const at = now();
  const record = { id: nextCode(db), ...a, coins: count(b.coins), streak: count(b.streak), goal: str(b.goal, 60), targetG: count(b.targetG), status: "pending", adminNote: "", createdAt: at, reviewedAt: null, reviewedBy: "" };
  db.applications.unshift(record);
  return record;
}

/** Add or update the ambassador with this phone. A community has one ambassador at a time. */
function saveAmbassador(db, b) {
  const phone = phone10(b.phone);
  if (!/^[6-9]\d{9}$/.test(phone)) fail(400, "A valid mobile number is required.");
  const at = now();
  let record = db.ambassadors.find((x) => x.phone === phone);
  if (!record) {
    // The id shows up in public content, so it must not contain the phone number.
    const code = b.code || nextCode(db);
    record = { id: `amb_${code.replace("EPA-", "")}`, uid: "", phone, code, coins: 0, streak: 0, createdAt: at };
    db.ambassadors.unshift(record);
  }
  const level = LEVEL_TITLES[b.level] ? b.level : "leader";
  const active = b.active !== false;
  const communities = active ? cleanCommunities(b.communities) : [];
  Object.assign(record, {
    uid: str(b.uid, 80) || record.uid,
    name: str(b.name, 80) || record.name,
    city: str(b.city, 80) || record.city || "",
    email: str(b.email, 160) || record.email || "",
    level,
    title: LEVEL_TITLES[level],
    communities,
    active,
    updatedAt: at,
  });
  if (b.coins != null) record.coins = count(b.coins);
  if (b.streak != null) record.streak = count(b.streak);
  const taken = new Set(communities.map((c) => c.id));
  db.ambassadors.forEach((x) => {
    if (x === record || !x.communities.some((c) => taken.has(c.id))) return;
    x.communities = x.communities.filter((c) => !taken.has(c.id));
    x.updatedAt = at;
  });
  return record;
}

function review(db, id, b) {
  const record = db.applications.find((a) => a.id === id);
  if (!record) fail(404, "Application not found");
  if (record.status !== "pending") fail(409, "This application was already decided.");
  if (!["approve", "reject"].includes(b.decision)) fail(400, "decision must be approve or reject");
  const note = str(b.note, 500);
  if (b.decision === "reject" && !note) fail(400, "Write the reason for rejecting.");
  if (b.decision === "approve") {
    saveAmbassador(db, { ...record, code: record.id, level: b.level, communities: b.communities, active: true });
  }
  Object.assign(record, { status: b.decision === "approve" ? "approved" : "rejected", adminNote: note, reviewedAt: now(), reviewedBy: str(b.reviewer, 80) || "Admin" });
  return record;
}

/** Handles the routes above. Returns [status, body, changed] or null when the path is not one of them. */
export function handleAmbassadors({ db, method, parts: [root, id, sub], query, body }) {
  if (!["applications", "ambassadors", "referrals"].includes(root)) return null;
  // Databases saved before this feature do not have these lists.
  db.applications ||= [];
  db.ambassadors ||= [];
  db.referrals ||= [];
  const phone = phone10(query.phone);

  if (root === "applications") {
    if (!id && method === "GET") return [200, db.applications];
    if (!id && method === "POST") return [201, apply(db, body), true];
    if (sub === "review" && method === "POST") return [200, review(db, id, body), true];
  }

  if (root === "ambassadors") {
    if (id === "status" && method === "GET") {
      const mine = (x) => (query.uid && x.uid === query.uid) || (phone && x.phone === phone);
      return [200, { application: db.applications.find(mine) || null, ambassador: db.ambassadors.find((x) => x.active && mine(x)) || null }];
    }
    if (!id && method === "GET") return [200, db.ambassadors.filter((x) => !query.phone || x.phone === phone)];
    if (!id && method === "POST") return [200, saveAmbassador(db, body), true];
    if (id && method === "PATCH") {
      const record = db.ambassadors.find((x) => x.id === id);
      if (!record) fail(404, "Ambassador not found");
      const b = body;
      if (b.coins != null) record.coins = count(b.coins);
      if (b.streak != null) record.streak = count(b.streak);
      return [200, record, true];
    }
  }

  if (root === "referrals" && !id) {
    if (method === "GET") return [200, db.referrals.filter((r) => r.code === query.code)];
    if (method === "POST") {
      const b = body;
      const uid = str(b.uid, 80);
      const code = str(b.code, 20);
      if (!uid || !/^EPA-\d{5,}$/.test(code)) fail(400, "code and uid are required");
      const own = db.ambassadors.some((x) => x.code === code && x.uid === uid);
      const known = db.referrals.find((r) => r.uid === uid);
      if (own || known) return [200, known || { ignored: true }];
      // The ambassador only sees a first name and city.
      const record = { id: `ref_${Date.now().toString(36)}`, code, uid, name: str(b.name, 80).split(" ")[0], city: str(b.city, 80), createdAt: now() };
      db.referrals.unshift(record);
      return [201, record, true];
    }
  }
  return null;
}
