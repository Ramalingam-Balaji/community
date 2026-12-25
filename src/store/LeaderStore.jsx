import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BASE_CHALLENGES, BASE_COMMUNITIES, LEADERS, buildSeed } from "../data/seed";
import { DEMO_MODE, api } from "../api/communityApi";

// Leader dashboard state.
// - Moderation data (members, proofs, reports) is local demo data
//   (localStorage) until the leader APIs exist.
// - Public content changes go to the Community API as change requests. They
//   reach the website only after an admin approves them.

const DATA_KEY = "pc_leader_data_v1";
const SESSION_KEY = "pc_leader_session";
const COMMUNITY_KEY = "pc_leader_community";
const POLL_MS = 20000;

const LeaderContext = createContext(null);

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
  const leader = useMemo(() => LEADERS.find((l) => l.id === session?.leaderId) || null, [session]);
  const [communityId, setCommunityIdState] = useState(() => localStorage.getItem(COMMUNITY_KEY) || "");
  const activeId = leader ? (leader.communityIds.includes(communityId) ? communityId : leader.communityIds[0]) : "";

  const [requests, setRequests] = useState([]);
  const [published, setPublished] = useState(null);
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

  const login = useCallback((leaderId) => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ leaderId, at: new Date().toISOString() }));
    setSession({ leaderId });
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, []);

  const setCommunityId = useCallback((id) => {
    localStorage.setItem(COMMUNITY_KEY, id);
    setCommunityIdState(id);
  }, []);

  // ---- Community API (change requests + what is live) -------------------
  const refresh = useCallback(async () => {
    if (!activeId) return;
    try {
      const [reqs, pub] = await Promise.all([api.listRequests({ communityId: activeId }), api.published(activeId)]);
      setRequests(reqs);
      setPublished(pub);
      setApiState({ loading: false, error: "" });
    } catch (err) {
      setApiState({ loading: false, error: err.message });
    }
  }, [activeId]);

  useEffect(() => {
    if (!activeId) return undefined;
    setApiState((s) => ({ ...s, loading: true }));
    refresh();
    const t = setInterval(refresh, POLL_MS);
    return () => clearInterval(t);
  }, [activeId, refresh]);

  const base = BASE_COMMUNITIES[activeId];
  const community = useMemo(() => {
    if (!base) return null;
    return {
      ...base,
      ...(published?.profile || {}),
      rules: published?.rules || base.rules,
    };
  }, [base, published]);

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
        communityName: base?.title,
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
    [activeId, base, leader, refresh, toast]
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
        const msg = { approve: "Approved. It's now live on the website.", changes: "Sent back to the leader with your note.", reject: "Request rejected." };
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
  const local = data.communities[activeId] || { members: [], submissions: [], reports: [], growth: [], activity: [] };

  const updateLocal = useCallback(
    (key, fn) => {
      setData((d) => {
        const c = d.communities[activeId];
        return { ...d, communities: { ...d.communities, [activeId]: { ...c, [key]: fn(c[key]) } } };
      });
    },
    [activeId]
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
    communityId: activeId, setCommunityId, community, live, local, settings: data.settings,
    requests, apiState, refresh, submitChange, editRequest, withdrawRequest, reviewRequest, openRequestFor, demoMode: DEMO_MODE,
    updateLocal, addActivity, setSettings, resetDemo,
    toast, toasts,
  };

  return <LeaderContext.Provider value={value}>{children}</LeaderContext.Provider>;
}

export const useLeader = () => useContext(LeaderContext);
