import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Award, Camera, Check, Pencil, Square, Trash2, Trophy, Video, X } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { Badge, Button, Card, ConfirmDialog, DataTable, EmptyState, Field, Modal, PageHeader, Select, StatusBadge, Tabs, UserCell } from "../components/ui";
import { ApiErrorBanner, OpenRequestBanner, RequestStatusBadge } from "../components/RequestParts";
import ChallengeEditor from "../components/ChallengeEditor";
import { DaysReview, MAX_DAYS, dayProblem } from "../components/challengeDays";
import { useTab } from "../utils/hooks";
import { fmtDate, fmtNum, timeAgo } from "../utils/format";

function ChallengeCard({ c, badge, children }) {
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-theme-accent-soft text-theme-accent sm:h-11 sm:w-11"><Trophy size={20} /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h3 className="break-words font-extrabold">{c.title}</h3>{badge}</div>
          <p className="mt-0.5 text-sm text-theme-ink-muted">{c.subtitle}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
        <Badge tone="teal">{c.durationDays} days</Badge>
        {c.startDate && <Badge tone="blue">Starts {fmtDate(c.startDate)}</Badge>}
        {c.rewardCoins != null && <Badge tone="orange"><Award size={11} /> {c.rewardCoins} coins</Badge>}
        {c.participantsCount != null && <Badge tone="gray">{fmtNum(c.participantsCount)} joined</Badge>}
      </div>
      {c.days?.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-bold text-theme-primary">See all {c.days.length} days</summary>
          <div className="mt-2"><DaysReview days={c.days} /></div>
        </details>
      )}
      {!c.days?.length && c.dailyTasks?.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {c.dailyTasks.map((t) => <li key={t} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-theme-sparkle" />{t}</li>)}
        </ul>
      )}
      {children && <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">{children}</div>}
    </Card>
  );
}

function Drafts({ onEdit }) {
  const { local, updateLocal, toast } = useLeader();
  const [deleting, setDeleting] = useState(null);
  const drafts = local.drafts || [];
  if (!drafts.length) return null;
  return (
    <section>
      <h3 className="mb-2 text-sm font-extrabold text-theme-ink-muted">Drafts (only you can see these)</h3>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {drafts.map((d) => {
          const length = Math.min(MAX_DAYS, Number(d.form.durationDays));
          const ready = d.form.days.slice(0, length).filter((x) => !dayProblem(x)).length;
          return (
            <ChallengeCard key={d.id} c={{ ...d.form, title: d.form.title || "Untitled challenge", days: null }} badge={<Badge tone="gray">Draft</Badge>}>
              <span className="w-full text-xs text-theme-ink-muted">{ready} of {length} days ready · saved {timeAgo(d.updatedAt)}</span>
              <Button size="sm" icon={Pencil} onClick={() => onEdit({ draft: d })}>Continue</Button>
              <Button size="sm" tone="ghost" icon={Trash2} onClick={() => setDeleting(d)}>Delete</Button>
            </ChallengeCard>
          );
        })}
      </div>
      <ConfirmDialog open={Boolean(deleting)} title="Delete this draft?" message="Its details and day content will be lost." confirmLabel="Delete draft" onClose={() => setDeleting(null)}
        onConfirm={() => { updateLocal("drafts", (list = []) => list.filter((x) => x.id !== deleting.id)); setDeleting(null); toast("Draft deleted.", "info"); }} />
    </section>
  );
}

function LiveChallenges({ onEdit }) {
  const { live, requests, openRequestFor, submitChange, withdrawRequest, toast } = useLeader();
  const [ending, setEnding] = useState(null);
  const waiting = requests.filter((r) => r.type === "challenge" && ["pending", "changes_requested"].includes(r.status) && r.action === "create");
  return (
    <div className="space-y-5">
      <Drafts onEdit={onEdit} />
      {waiting.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-extrabold text-theme-ink-muted">Waiting for approval</h3>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {waiting.map((r) => (
              <ChallengeCard key={r.id} c={r.payload} badge={<RequestStatusBadge status={r.status} />}>
                {r.adminNote && <p className="w-full rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-900">Admin: “{r.adminNote}”</p>}
                <Button size="sm" tone="outline" icon={Pencil} onClick={() => onEdit({ request: r })}>Edit</Button>
                <Button size="sm" tone="ghost" onClick={() => withdrawRequest(r.id)}>Withdraw</Button>
              </ChallengeCard>
            ))}
          </div>
        </section>
      )}
      <section>
        <h3 className="mb-2 text-sm font-extrabold text-theme-ink-muted">Your challenges on the website</h3>
        {live.challenges.length ? (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {live.challenges.map((c) => {
              const open = openRequestFor("challenge", c.id);
              return (
                <div key={c.id} className="space-y-2">
                  <ChallengeCard c={c} badge={<Badge tone="green">Live</Badge>}>
                    {!open && <Button size="sm" tone="outline" icon={Pencil} onClick={() => onEdit({ challenge: c })}>Edit</Button>}
                    {!open && <Button size="sm" tone="danger-outline" icon={Square} onClick={() => setEnding(c)}>End challenge</Button>}
                  </ChallengeCard>
                  <OpenRequestBanner request={open} onEdit={(r) => onEdit({ request: r })} />
                </div>
              );
            })}
          </div>
        ) : (
          <Card><EmptyState icon={Trophy} text="No community challenges live yet. Create one to get members going." /></Card>
        )}
      </section>
      {live.officialChallenges.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-extrabold text-theme-ink-muted">EatProtein challenges in your community (run by the admin)</h3>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {live.officialChallenges.map((c) => <ChallengeCard key={c.id} c={c} badge={<Badge tone="purple">Official</Badge>} />)}
          </div>
        </section>
      )}
      <ConfirmDialog open={Boolean(ending)} title={`End “${ending?.title}”?`} message="After approval the challenge leaves the website. Members keep the coins they've earned." confirmLabel="Send to admin"
        onClose={() => setEnding(null)}
        onConfirm={async () => {
          const c = ending;
          setEnding(null);
          try {
            await submitChange({ type: "challenge", action: "delete", targetId: c.id, summary: `End challenge: ${c.title}`, payload: {}, before: { title: c.title } });
          } catch (e) {
            toast(e.message, "error");
          }
        }} />
    </div>
  );
}

function Proofs() {
  const { local, updateLocal, addActivity, toast } = useLeader();
  const [status, setStatus] = useState("pending");
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");
  const rows = local.submissions.filter((s) => status === "all" || s.status === status);
  const decide = (s, next, why = "") => {
    updateLocal("submissions", (list) => list.map((x) => (x.id === s.id ? { ...x, status: next, reason: why } : x)));
    addActivity(`${s.memberName}'s Day ${s.dayNo} proof was ${next}`);
    toast(next === "approved" ? `Approved. ${s.memberName.split(" ")[0]} gets today's coins.` : "Proof rejected; the member can send it again.");
  };
  const columns = [
    { key: "memberName", label: "Member", render: (s) => <UserCell user={{ name: s.memberName }} sub={timeAgo(s.createdAt)} /> },
    { key: "challenge", label: "Challenge", render: (s) => <span className="text-sm"><b className="block">{s.challenge}</b>Day {s.dayNo}</span> },
    { key: "note", label: "Proof", wide: true, render: (s) => <span className="flex max-w-[280px] items-start gap-2 text-sm">{s.fileType === "video" ? <Video size={16} className="shrink-0 text-theme-primary" /> : <Camera size={16} className="shrink-0 text-theme-primary" />}{s.note || <i className="text-theme-ink-muted">No note</i>}</span> },
    { key: "status", label: "Status", render: (s) => <span><StatusBadge status={s.status} />{s.reason && <span className="block text-xs text-theme-ink-muted">{s.reason}</span>}</span> },
    { key: "a", label: "", className: "text-right", mobileActions: "bottom", render: (s) => s.status === "pending" && (
      <span className="inline-flex gap-1.5">
        <Button size="sm" tone="success" icon={Check} onClick={() => decide(s, "approved")}>Approve</Button>
        <Button size="sm" tone="danger-outline" icon={X} onClick={() => { setRejecting(s); setReason(""); }}>Reject</Button>
      </span>
    ) },
  ];
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
        <p className="min-w-[200px] flex-1 text-sm text-theme-ink-muted">Members send a photo or video for each day. Approving gives them that day's coins right away.</p>
        <Select value={status} onChange={setStatus} aria-label="Filter proofs" options={[["pending", "To review"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]]} className="w-full sm:w-40" />
      </div>
      <DataTable columns={columns} rows={rows} empty="No proofs here." />
      <Modal open={Boolean(rejecting)} onClose={() => setRejecting(null)} size="sm" title="Reject this proof?"
        footer={<><Button tone="outline" onClick={() => setRejecting(null)}>Cancel</Button><Button tone="danger" onClick={() => { if (reason.trim().length < 5) return toast("Tell the member why.", "error"); decide(rejecting, "rejected", reason.trim()); setRejecting(null); }}>Reject</Button></>}>
        <Field label="Reason the member sees"><input className="input" maxLength={160} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. The photo doesn't show the meal" /></Field>
      </Modal>
    </Card>
  );
}

export default function Challenges() {
  const { local, live, requests } = useLeader();
  const [tab, setTab] = useTab("live");
  const [params, setParams] = useSearchParams();
  const [editor, setEditor] = useState(null);

  useEffect(() => {
    if (params.get("new")) {
      setEditor({});
      const next = new URLSearchParams(params);
      next.delete("new");
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const proofCount = local.submissions.filter((s) => s.status === "pending").length;
  const waiting = requests.filter((r) => r.type === "challenge" && ["pending", "changes_requested"].includes(r.status)).length;
  return (
    <>
      <PageHeader title="Challenges" sub="Build challenges day by day, send them for approval, and review their daily proofs." actions={<Button icon={Trophy} onClick={() => setEditor({})}>New challenge</Button>} />
      <ApiErrorBanner />
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={[["live", "Challenges", live.challenges.length + waiting], ["proofs", "Proofs to review", proofCount]]} />
      {tab === "live" ? <LiveChallenges onEdit={setEditor} /> : <Proofs />}
      {editor && <ChallengeEditor {...editor} onClose={() => setEditor(null)} />}
    </>
  );
}
