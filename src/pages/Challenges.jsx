import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Award, Camera, Check, Pencil, Square, Trophy, Video, X } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { GOALS } from "../data/seed";
import { Badge, Button, Card, ConfirmDialog, DataTable, EmptyState, Field, Modal, PageHeader, Select, StatusBadge, Tabs, UserCell } from "../components/ui";
import { ApiErrorBanner, ApprovalNote, OpenRequestBanner, RequestStatusBadge } from "../components/RequestParts";
import ListEditor from "../components/ListEditor";
import { useTab } from "../utils/hooks";
import { fmtDate, fmtNum, timeAgo } from "../utils/format";

const FIELDS = ["title", "subtitle", "durationDays", "startDate", "goal", "rewardCoins", "rewardPoints", "dailyTasks"];
const pick = (o) => Object.fromEntries(FIELDS.map((k) => [k, o[k]]));
const tomorrow = () => new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const emptyChallenge = () => ({ title: "", subtitle: "", durationDays: 21, startDate: tomorrow(), goal: "Eat More Protein", rewardCoins: 50, rewardPoints: 100, dailyTasks: ["Log every meal with its protein grams"] });

function ChallengeEditor({ open, onClose, challenge, request }) {
  const { submitChange, editRequest, community } = useLeader();
  const [form, setForm] = useState(emptyChallenge);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(request ? { ...emptyChallenge(), ...request.payload } : challenge ? { ...emptyChallenge(), ...pick(challenge) } : { ...emptyChallenge(), goal: community.goal });
  }, [open, challenge, request, community.goal]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));

  const submit = async () => {
    setError("");
    const p = {
      ...form,
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      durationDays: Number(form.durationDays),
      rewardCoins: Number(form.rewardCoins),
      rewardPoints: Number(form.rewardPoints),
      dailyTasks: form.dailyTasks.map((t) => t.trim()).filter(Boolean),
    };
    if (p.title.length < 5) return setError("Give the challenge a name of at least 5 characters.");
    if (p.subtitle.length < 15) return setError("Describe the challenge in at least 15 characters.");
    if (!challenge && p.startDate < new Date().toISOString().slice(0, 10)) return setError("The start date can't be in the past.");
    if (p.rewardCoins < 0 || p.rewardCoins > 200) return setError("Coins must be between 0 and 200. Higher rewards need the admin's own setup.");
    if (!p.dailyTasks.length) return setError("Add at least one daily task.");
    setBusy(true);
    try {
      if (request) await editRequest(request.id, { payload: p, summary: `${request.action === "create" ? "New challenge" : "Edit challenge"}: ${p.title}` });
      else if (challenge) await submitChange({ type: "challenge", action: "update", targetId: challenge.id, summary: `Edit challenge: ${p.title}`, payload: p, before: pick(challenge) });
      else await submitChange({ type: "challenge", action: "create", summary: `New challenge: ${p.title}`, payload: p });
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={request ? "Fix and send again" : challenge ? "Edit challenge" : "New community challenge"}
      footer={<><Button tone="outline" onClick={onClose}>Cancel</Button><Button icon={Trophy} onClick={submit} disabled={busy}>{busy ? "Sending…" : "Send for approval"}</Button></>}>
      <div className="space-y-4">
        <ApprovalNote>The challenge appears on the website, and members can join it, once the admin approves it. Coins are paid by EatProtein.</ApprovalNote>
        {request?.adminNote && <p className="rounded-xl bg-violet-50 px-3 py-2 text-sm text-violet-900">Admin: “{request.adminNote}”</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
        <Field label="Challenge name"><input className="input" maxLength={80} value={form.title} onChange={set("title")} placeholder="e.g. 14-Day Paneer Power" /></Field>
        <Field label="What members do" hint={`${form.subtitle.length}/200`}><textarea rows={2} className="input" maxLength={200} value={form.subtitle} onChange={set("subtitle")} /></Field>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Length"><Select value={String(form.durationDays)} onChange={set("durationDays")} options={[["7", "7 days"], ["14", "14 days"], ["21", "21 days"], ["30", "30 days"]]} /></Field>
          <Field label="Starts on"><input type="date" className="input" min={challenge ? undefined : tomorrow()} value={form.startDate} onChange={set("startDate")} /></Field>
          <Field label="Goal" className="col-span-2 sm:col-span-1"><Select value={form.goal} onChange={set("goal")} options={GOALS} /></Field>
          <Field label="Coins on completion" hint="0–200"><input type="number" min="0" max="200" className="input" value={form.rewardCoins} onChange={set("rewardCoins")} /></Field>
          <Field label="Leaderboard points"><input type="number" min="0" max="500" className="input" value={form.rewardPoints} onChange={set("rewardPoints")} /></Field>
        </div>
        <Field label="Daily tasks" hint="What members do every day. Members send a photo or video as proof.">
          <ListEditor items={form.dailyTasks} onChange={set("dailyTasks")} numbered max={6} maxLength={120} placeholder="e.g. 30 g protein at breakfast" />
        </Field>
      </div>
    </Modal>
  );
}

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
      {c.dailyTasks?.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {c.dailyTasks.map((t) => <li key={t} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-theme-sparkle" />{t}</li>)}
        </ul>
      )}
      {children && <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">{children}</div>}
    </Card>
  );
}

function LiveChallenges({ onEdit }) {
  const { live, requests, openRequestFor, submitChange, withdrawRequest, toast } = useLeader();
  const [ending, setEnding] = useState(null);
  const waiting = requests.filter((r) => r.type === "challenge" && ["pending", "changes_requested"].includes(r.status) && r.action === "create");
  return (
    <div className="space-y-5">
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
      <PageHeader title="Challenges" sub="Run challenges for your members and review their daily proofs." actions={<Button icon={Trophy} onClick={() => setEditor({})}>New challenge</Button>} />
      <ApiErrorBanner />
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={[["live", "Challenges", live.challenges.length + waiting], ["proofs", "Proofs to review", proofCount]]} />
      {tab === "live" ? <LiveChallenges onEdit={setEditor} /> : <Proofs />}
      <ChallengeEditor open={Boolean(editor)} onClose={() => setEditor(null)} challenge={editor?.challenge} request={editor?.request} />
    </>
  );
}
