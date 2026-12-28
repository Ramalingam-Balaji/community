import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BASE_CHALLENGES, BASE_COMMUNITIES, LEADERS, buildCommunity, buildNewCommunity, buildSeed, communityFromAdmin } from "../data/seed";
import { DEMO_MODE, api } from "../api/communityApi";

// Ambassador dashboard state. ("Leader" in the code is the Protein Ambassador.)
// - Who can sign in: ambassadors approved in the admin panel (Community API),
//   plus the sample ones in data/seed.js.
// - Moderation data (members, proofs, reports) is local demo data
//   (localStorage) until the leader APIs exist.
// - Public content changes go to the Community API as change requests. They
//   reach the website only after an admin approves them.

const DATA_KEY = "pc_leader_data_v1";
const SESSION_KEY = "pc_leader_session";
const COMMUNITY_KEY = "pc_leader_community";
const POLL_MS = 20000;

const EMPTY = { members: [], submissions: [], reports: [], growth: [], activity: [] };

const LeaderContext = createContext(null);

/** Ambassador record of the Community API in the shape this app uses. */
const fromApi = (a) => ({
  id: a.id, name: a.name, phone: a.phone, title: a.title, avatar: null, code: a.code, coins: a.coins, streak: a.streak,
  communityIds: a.communities.map((c) => c.id), communities: a.communities, approved: true,
});

/** Who signs in with this number: an approved ambassador first, else a sample one. null = nobody. */
export async function findLeader(phone) {
  const sample = LEADERS.find((l) => l.phone === phone) || null;
  let record;
  try {
    record = await api.findAmbassador(phone);
  } catch (err) {
    if (sample) return sample;
    throw err;
  }
  if (record) return record.active ? fromApi(record) : null;
  return sample;
}

const loadData = () => {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* use the seed */
  }
  return buildSeed();
};

let counter = 0;
export const newId = (p = "id") => `${p}${Date.now().toString(36)}${(counter++).toString(36)}`;

export function LeaderProvider({ children }) {
  const [data, setData] = useState(loadData);
  const [toasts, setToasts] = useState([]);
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  });
  // An approved ambassador's communities come with the ambassador record. A sample
  // one has no record: the communities they added are kept with the session.
  const leader = useMemo(() => {
    if (session?.ambassador) return session.ambassador;
    const sample = LEADERS.find((l) => l.id === session?.leaderId);
    if (!sample) return null;
    const added = session.added || [];
    return { ...sample, communityIds: [...sample.communityIds, ...added.map((c) => c.id)], communities: added };
  }, [session]);
  const [communityId, setCommunityIdState] = useState(() => localStorage.getItem(COMMUNITY_KEY) || "");
  const activeId = leader ? (leader.communityIds.includes(communityId) ? communityId : leader.communityIds[0] || "") : "";

  const [requests, setRequests] = useState([]);
  const [publishedById, setPublishedById] = useState({});
  const published = publishedById[activeId] || null;
  const [apiState, setApiState] = useState({ loading: true, error: "" });
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  }, [data]);

  const toast = useCallback((message, tone = "success") => {
    const id = newId("t");
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const login = useCallback((person) => {
    const next = { leaderId: person.id, ambassador: person.approved ? person : undefined };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, []);

  // The admin can change an ambassador's communities or level, or end the role, at any time.
  const phone = leader?.phone;
  const checkAccess = useRef(async () => {});
  useEffect(() => {
    if (!phone) return undefined;
    let alive = true;
    const check = async () => {
      const person = await findLeader(phone).catch(() => undefined);
      if (!alive || person === undefined) return;
      if (!person) {
        logout();
        toast("Your ambassador access has ended. Please contact the EatProtein team.", "error");
      } else if (person.approved) {
        setSession((s) => {
          const next = { leaderId: person.id, ambassador: person };
          if (!s || JSON.stringify(s) === JSON.stringify(next)) return s;
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
          return next;
        });
      }
    };
    checkAccess.current = check;
    check();
    const t = setInterval(check, POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [phone, logout, toast]);

  const setCommunityId = useCallback((id) => {
    localStorage.setItem(COMMUNITY_KEY, id);
    setCommunityIdState(id);
  }, []);

  // ---- Community API (change requests + what is live) -------------------
  const leaderId = leader?.id;
  const isRecord = Boolean(leader?.approved);
  const idsKey = leader?.communityIds.join(",") || "";
  const refresh = useCallback(async () => {
    if (!leaderId) return;
    const ids = idsKey ? idsKey.split(",") : [];
    try {
      const [mine, forActive, ...pubs] = await Promise.all([
        api.listRequests({ leaderId }),
        activeId ? api.listRequests({ communityId: activeId }) : [],
        ...ids.map((id) => api.published(id)),
      ]);
      // New communities are listed whichever community is open.
      const added = mine.filter((r) => r.type === "community");
      const known = new Set(forActive.map((r) => r.id));
      setRequests([...forActive, ...added.filter((r) => !known.has(r.id))].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setPublishedById(Object.fromEntries(ids.map((id, i) => [id, pubs[i]])));
      setApiState({ loading: false, error: "" });

      const approved = added.filter((r) => r.status === "approved");
      if (!isRecord) {
        const list = approved.map((r) => ({ id: r.communityId, title: r.communityName, category: r.payload.category, description: r.payload.description, membersCount: 1 }));
        setSession((s) => {
          if (!s || s.ambassador || JSON.stringify(s.added || []) === JSON.stringify(list)) return s;
          const next = { ...s, added: list };
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
          return next;
        });
      } else if (approved.some((r) => !ids.includes(r.communityId))) {
        checkAccess.current(); // just approved: get the updated record now
      }
    } catch (err) {
      setApiState({ loading: false, error: err.message });
    }
  }, [activeId, leaderId, idsKey, isRecord]);

  useEffect(() => {
    if (!leaderId) return undefined;
    setApiState((s) => ({ ...s, loading: true }));
    refresh();
    const t = setInterval(refresh, POLL_MS);
    return () => clearInterval(t);
  }, [leaderId, refresh]);

  /** Live details of any community this ambassador runs, also ones that are not in the sample list. */
  const communityInfo = useCallback(
    (id) => {
      const added = leader?.communities?.find((c) => c.id === id);
      const base = BASE_COMMUNITIES[id] || (added ? communityFromAdmin(added) : null);
      if (!base) return null;
      const pub = publishedById[id];
      return { ...base, ...(pub?.profile || {}), rules: pub?.rules || base.rules };
    },
    [leader, publishedById]
  );
  const community = useMemo(() => communityInfo(activeId), [communityInfo, activeId]);

  const live = useMemo(
    () => ({
      posts: published?.posts || [],
      challenges: published?.challenges || [],
      events: published?.events || [],
      officialChallenges: BASE_CHALLENGES[activeId] || [],
      removedMembers: published?.members?.removed || [],
      roles: published?.members?.roles || {},
    }),
    [published, activeId]
  );

  /** Sends a change to the admin. Nothing goes live until it is approved. */
  const submitChange = useCallback(
    async ({ type, action, targetId = "", summary, payload, before = null, note = "" }) => {
      const record = await api.createRequest({
        communityId: activeId,
        communityName: community?.title,
        type,
        action,
        targetId,
        summary,
        payload,
        before,
        note,
        leader: { id: leader.id, name: leader.name },
      });
      await refresh();
      toast("Sent to the admin for approval. It goes live once approved.");
      return record;
    },
    [activeId, community?.title, leader, refresh, toast]
  );

  /** Sends a new community (details and rules) to the admin. It is created once approved. */
  const submitCommunity = useCallback(
    async ({ payload, note = "" }) => {
      const record = await api.createRequest({
        type: "community", action: "create", summary: `New community: ${payload.title}`, payload, note,
        leader: { id: leader.id, name: leader.name, phone: leader.phone },
      });
      await refresh();
      toast("Sent to the admin for approval. Your new community goes live once approved.");
      return record;
    },
    [leader, refresh, toast]
  );

  const editRequest = useCallback(
    async (id, body) => {
      const record = await api.editRequest(id, body);
      await refresh();
      toast("Request updated and sent again for approval.");
      return record;
    },
    [refresh, toast]
  );

  const withdrawRequest = useCallback(
    async (id) => {
      await api.withdrawRequest(id);
      await refresh();
      toast("Request withdrawn.", "info");
    },
    [refresh, toast]
  );

  /** Demo mode only: act as the EatProtein admin to show the full approval flow. */
  const reviewRequest = useCallback(
    async (id, decision, note) => {
      try {
        await api.reviewRequest(id, { decision, note });
        await refresh();
        const msg = { approve: "Approved. It's now live on the website.", changes: "Sent back to the ambassador with your note.", reject: "Request rejected." };
        toast(msg[decision], decision === "approve" ? "success" : "info");
        return true;
      } catch (e) {
        toast(e.message, "error");
        return false;
      }
    },
    [refresh, toast]
  );

  /** The open (pending / changes requested) request for an item, if any. */
  const openRequestFor = useCallback(
    (type, targetId = "") =>
      requests.find((r) => r.type === type && (r.targetId || "") === targetId && ["pending", "changes_requested"].includes(r.status)) || null,
    [requests]
  );

  // ---- Local moderation data -------------------------------------------
  const fallback = useMemo(() => {
    if (!activeId || !leader) return EMPTY;
    const base = BASE_COMMUNITIES[activeId];
    return base ? buildCommunity(activeId, leader, base.membersCount) : buildNewCommunity(activeId, leader);
  }, [activeId, leader]);
  const saved = data.communities[activeId] || fallback;
  // The sample data names a sample ambassador; show the one who is signed in.
  const local = useMemo(
    () => (leader?.approved ? { ...saved, members: saved.members.map((m) => (m.role === "leader" ? { ...m, name: leader.name } : m)) } : saved),
    [saved, leader]
  );

  const updateLocal = useCallback(
    (key, fn) => {
      setData((d) => {
        const c = d.communities[activeId] || fallback;
        return { ...d, communities: { ...d.communities, [activeId]: { ...c, [key]: fn(c[key]) } } };
      });
    },
    [activeId, fallback]
  );

  const addActivity = useCallback(
    (text) => updateLocal("activity", (list) => [{ id: newId("a"), text, at: new Date().toISOString() }, ...list].slice(0, 40)),
    [updateLocal]
  );

  const setSettings = useCallback((patch) => setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })), []);

  const resetDemo = useCallback(async () => {
    localStorage.removeItem(DATA_KEY);
    setData(buildSeed());
    if (DEMO_MODE) {
      await api.reset();
      await refresh();
    }
  }, [refresh]);

  const value = {
    session, leader, login, logout,
    communityId: activeId, setCommunityId, communityInfo, community, live, local, settings: data.settings,
    requests, apiState, refresh, submitChange, submitCommunity, editRequest, withdrawRequest, reviewRequest, openRequestFor, demoMode: DEMO_MODE,
    updateLocal, addActivity, setSettings, resetDemo,
    toast, toasts,
  };

  return <LeaderContext.Provider value={value}>{children}</LeaderContext.Provider>;
}

export const useLeader = () => useContext(LeaderContext);
