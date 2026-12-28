import { useMemo, useState } from "react";
import { Clock, Download, Link2, ShieldCheck, ShieldOff, UserMinus, Users, Volume2, VolumeX } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { Badge, Button, Card, DataTable, Field, Modal, PageHeader, RowMenu, SearchInput, Select, StatCard, StatusBadge, UserCell } from "../components/ui";
import { ApiErrorBanner } from "../components/RequestParts";
import { downloadCsv, fmtDate, timeAgo } from "../utils/format";

const WEBSITE_URL = (import.meta.env.VITE_WEBSITE_URL || "http://localhost:3000").replace(/\/$/, "");
const ROLE_LABEL = { leader: "Ambassador", moderator: "Moderator", member: "Member" };
const roleTone = { leader: "green", moderator: "blue", member: "gray" };

function RemoveModal({ member, onClose }) {
  const { submitChange, toast } = useLeader();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (reason.trim().length < 10) return toast("Tell the admin why (at least 10 characters).", "error");
    setBusy(true);
    try {
      await submitChange({
        type: "member",
        action: "remove",
        targetId: member.id,
        summary: `Remove member: ${member.name}`,
        payload: { memberId: member.id, memberName: member.name, reason: reason.trim() },
      });
      onClose();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open onClose={onClose} size="sm" title={`Remove ${member.name}?`} sub="The admin reviews every removal." footer={<><Button tone="outline" onClick={onClose}>Cancel</Button><Button tone="danger" icon={UserMinus} onClick={send} disabled={busy}>Send to admin</Button></>}>
      <p className="mb-3 text-sm text-theme-ink-muted">Until the admin approves, {member.name.split(" ")[0]} stays a member. To stop them posting right away, mute them.</p>
      <Field label="Reason"><textarea rows={3} className="input" maxLength={400} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Repeated spam after two warnings" /></Field>
    </Modal>
  );
}

export default function Members() {
  const { communityId, local, live, updateLocal, addActivity, submitChange, openRequestFor, toast } = useLeader();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [removing, setRemoving] = useState(null);

  const members = useMemo(
    () => local.members.filter((m) => !live.removedMembers.includes(m.id)).map((m) => ({ ...m, role: live.roles[m.id] || m.role })),
    [local.members, live]
  );
  const rows = members.filter(
    (m) => (role === "all" || m.role === role) && (status === "all" || m.status === status) && (m.name.toLowerCase().includes(q.toLowerCase()) || m.city.toLowerCase().includes(q.toLowerCase()))
  );

  const setMute = (m, muted) => {
    updateLocal("members", (list) => list.map((x) => (x.id === m.id ? { ...x, status: muted ? "muted" : "active" } : x)));
    addActivity(`${m.name} was ${muted ? "muted for 7 days" : "unmuted"}`);
    toast(muted ? `${m.name} is muted for 7 days and can't post or comment.` : `${m.name} can post again.`);
  };

  const changeRole = async (m, next) => {
    try {
      await submitChange({
        type: "member",
        action: "role",
        targetId: m.id,
        summary: `${next === "moderator" ? "Make moderator" : "Remove moderator"}: ${m.name}`,
        payload: { memberId: m.id, memberName: m.name, role: next },
        before: { memberName: m.name, role: m.role },
      });
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const copyInvite = async () => {
    const link = `${WEBSITE_URL}/protein-club/community/${communityId}`;
    try {
      await navigator.clipboard.writeText(link);
      toast("Invite link copied");
    } catch {
      toast(link, "info");
    }
  };

  const columns = [
    { key: "name", label: "Member", sortable: true, render: (m) => <UserCell user={m} sub={m.city} /> },
    {
      key: "role", label: "Role", render: (m) => {
        const open = openRequestFor("member", m.id);
        return (
          <span className="flex flex-wrap items-center gap-1.5">
            <Badge tone={roleTone[m.role]}>{ROLE_LABEL[m.role]}</Badge>
            {open && <span title={open.summary} className="inline-flex items-center gap-1 text-xs font-bold text-theme-accent"><Clock size={12} /> {open.status === "changes_requested" ? "Admin replied" : "Awaiting admin"}</span>}
          </span>
        );
      },
    },
    { key: "joinedAt", label: "Joined", sortable: true, render: (m) => fmtDate(m.joinedAt) },
    { key: "lastActiveAt", label: "Last active", sortable: true, render: (m) => timeAgo(m.lastActiveAt) },
    { key: "streak", label: "Streak", sortable: true, render: (m) => `${m.streak} days` },
    { key: "proteinGoalHit", label: "Goal hit", sortable: true, render: (m) => `${m.proteinGoalHit}%` },
    { key: "status", label: "Status", render: (m) => <StatusBadge status={m.status} /> },
    {
      key: "a", label: "", className: "text-right", render: (m) =>
        m.role === "leader" ? null : (
          <RowMenu items={[
            m.status === "muted" ? { label: "Unmute", icon: Volume2, onClick: () => setMute(m, false) } : { label: "Mute for 7 days", icon: VolumeX, onClick: () => setMute(m, true) },
            !openRequestFor("member", m.id) && (m.role === "member"
              ? { label: "Make moderator", icon: ShieldCheck, onClick: () => changeRole(m, "moderator") }
              : { label: "Remove moderator", icon: ShieldOff, onClick: () => changeRole(m, "member") }),
            !openRequestFor("member", m.id) && { label: "Remove from community", icon: UserMinus, danger: true, onClick: () => setRemoving(m) },
          ]} />
        ),
    },
  ];

  const newThisMonth = members.filter((m) => Date.now() - new Date(m.joinedAt).getTime() < 30 * 864e5).length;

  return (
    <>
      <PageHeader
        title="Members"
        sub="Look after your members. Muting works right away; removals and role changes go to the admin."
        actions={<>
          <Button tone="outline" icon={Link2} onClick={copyInvite}>Copy invite link</Button>
          <Button tone="outline" icon={Download} onClick={() => downloadCsv("members.csv", rows.map((m) => ({ name: m.name, role: ROLE_LABEL[m.role], city: m.city, joined: fmtDate(m.joinedAt), streak: m.streak, goal_hit_pct: m.proteinGoalHit, status: m.status })))}>Export</Button>
        </>}
      />
      <ApiErrorBanner />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-5 xl:grid-cols-4">
        <StatCard icon={Users} value={members.length} label="Members in this list" tone="green" />
        <StatCard icon={ShieldCheck} value={members.filter((m) => m.role === "moderator").length} label="Moderators" tone="blue" />
        <StatCard icon={VolumeX} value={members.filter((m) => m.status === "muted").length} label="Muted" tone="orange" />
        <StatCard icon={Users} value={newThisMonth} label="Joined in the last 30 days" tone="teal" />
      </div>
      <Card>
        <div className="flex flex-wrap gap-2 p-3 sm:gap-3 sm:p-4">
          <SearchInput value={q} onChange={setQ} placeholder="Search by name or city" className="w-full sm:w-auto sm:min-w-[220px] sm:flex-1" />
          <Select value={role} onChange={setRole} aria-label="Filter by role" options={[["all", "All roles"], ["moderator", "Moderators"], ["member", "Members"], ["leader", "Ambassador"]]} className="min-w-0 flex-1 sm:w-44 sm:flex-none" />
          <Select value={status} onChange={setStatus} aria-label="Filter by status" options={[["all", "All statuses"], ["active", "Active"], ["muted", "Muted"]]} className="min-w-0 flex-1 sm:w-44 sm:flex-none" />
        </div>
        <DataTable columns={columns} rows={rows} empty="No members match." />
      </Card>
      {removing && <RemoveModal member={removing} onClose={() => setRemoving(null)} />}
    </>
  );
}
