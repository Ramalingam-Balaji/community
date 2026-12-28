import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Save, Trophy } from "lucide-react";
import { newId, useLeader } from "../store/LeaderStore";
import { GOALS } from "../data/seed";
import { Badge, Button, ConfirmDialog, Field, Modal, ProgressBar, Select, Tabs, cx } from "./ui";
import { ApprovalNote } from "./RequestParts";
import ListEditor from "./ListEditor";
import { MAX_ACTIVITIES, MAX_DAYS, cleanDay, dayProblem, fillDays } from "./challengeDays";

const FIELDS = ["title", "subtitle", "durationDays", "startDate", "goal", "rewardCoins", "days"];
const pick = (o) => Object.fromEntries(FIELDS.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const today = () => new Date().toISOString().slice(0, 10);
const tomorrow = () => new Date(Date.now() + 864e5).toISOString().slice(0, 10);

/** Form values from a new, saved, live or requested challenge. */
const toForm = (source, goal) => {
  const f = { title: "", subtitle: "", durationDays: MAX_DAYS, startDate: tomorrow(), goal, rewardCoins: 50, ...pick(source || {}) };
  // Challenges made before day content existed had one task list for every day.
  return { ...f, durationDays: Math.min(MAX_DAYS, Number(f.durationDays) || MAX_DAYS), days: fillDays(f.days, source?.dailyTasks) };
};

function detailsProblem(f, isNew) {
  if (f.title.trim().length < 5) return "Give the challenge a name of at least 5 characters.";
  if (f.subtitle.trim().length < 15) return "Describe the challenge in at least 15 characters.";
  if (!f.startDate) return "Choose a start date.";
  if (isNew && f.startDate < today()) return "The start date can't be in the past.";
  const coins = Number(f.rewardCoins);
  if (f.rewardCoins === "" || !Number.isInteger(coins) || coins < 0 || coins > 200) return "Coins must be a whole number between 0 and 200. Higher rewards need the admin's own setup.";
  return "";
}

/**
 * Create or edit a challenge: details, then every day's title, video,
 * activities and assignment. It goes to the admin only when all days are ready.
 */
export default function ChallengeEditor({ challenge, request, draft, onClose }) {
  const { submitChange, editRequest, updateLocal, community, toast } = useLeader();
  const isNew = !challenge && request?.action !== "update";
  const canDraft = !challenge && !request;
  const [form, setForm] = useState(() => toForm(request?.payload || challenge || draft?.form, community.goal));
  const [step, setStep] = useState("details");
  const [sel, setSel] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [asking, setAsking] = useState(false);

  const length = Number(form.durationDays);
  const days = form.days.slice(0, length);
  const index = Math.min(sel, length - 1);
  const day = days[index];
  const ready = days.filter((d) => !dayProblem(d)).length;

  const change = (patch) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); setError(""); };
  const set = (k) => (e) => change({ [k]: e?.target ? e.target.value : e });
  const patchDay = (p) => change({ days: form.days.map((d, i) => (i === index ? { ...d, ...p } : d)) });
  const goToDay = (i) => { setSel(i); setError(""); };

  const saveDraft = () => {
    const record = { id: draft?.id || newId("draft"), form, updatedAt: new Date().toISOString() };
    updateLocal("drafts", (list = []) => [record, ...list.filter((d) => d.id !== record.id)]);
    toast("Draft saved in this browser. The admin can't see it yet.");
    onClose();
  };

  const requestClose = () => {
    if (busy) return;
    if (dirty && !asking) setAsking(true);
    else if (!dirty) onClose();
  };

  const submit = async () => {
    const problem = detailsProblem(form, isNew);
    if (problem) { setStep("details"); return setError(problem); }
    const missing = days.findIndex((d) => dayProblem(d));
    if (missing >= 0) {
      setStep("days");
      setSel(missing);
      return setError(`Day ${missing + 1}: ${dayProblem(days[missing])}`);
    }
    const payload = {
      title: form.title.trim(), subtitle: form.subtitle.trim(), durationDays: length, startDate: form.startDate,
      goal: form.goal, rewardCoins: Number(form.rewardCoins), days: days.map(cleanDay),
    };
    setBusy(true);
    setError("");
    try {
      if (request) await editRequest(request.id, { payload, summary: `${request.action === "create" ? "New challenge" : "Edit challenge"}: ${payload.title}` });
      else if (challenge) await submitChange({ type: "challenge", action: "update", targetId: challenge.id, summary: `Edit challenge: ${payload.title}`, payload, before: pick(challenge) });
      else await submitChange({ type: "challenge", action: "create", summary: `New challenge: ${payload.title}`, payload });
      if (draft) updateLocal("drafts", (list = []) => list.filter((d) => d.id !== draft.id));
      onClose();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={requestClose} size="xl"
      title={request ? "Edit and send again" : challenge ? "Edit challenge" : "New community challenge"}
      sub={`${ready} of ${length} days ready`}
      footer={<>
        {canDraft && <Button tone="outline" icon={Save} onClick={saveDraft} disabled={busy}>Save draft</Button>}
        {step === "details" && <Button tone="outline" icon={ChevronRight} onClick={() => { setError(""); setStep("days"); }}>Add day content</Button>}
        <Button icon={Trophy} onClick={submit} disabled={busy}>{busy ? "Sending…" : "Send for approval"}</Button>
      </>}>
      <div className="space-y-4">
        <Tabs value={step} onChange={(s) => { setStep(s); setError(""); }} tabs={[["details", "1. Details"], ["days", "2. Day content", `${ready}/${length}`]]} />
        {request?.adminNote && <p className="rounded-xl bg-violet-50 px-3 py-2 text-sm text-violet-900">Admin: “{request.adminNote}”</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}

        {step === "details" ? (
          <>
            <ApprovalNote>Fill in the details and every day's content, then send it. Members see the challenge on the website once the admin approves it.</ApprovalNote>
            <Field label="Challenge name"><input className="input" aria-label="Challenge name" maxLength={80} value={form.title} onChange={set("title")} placeholder="e.g. 14-Day Paneer Power" /></Field>
            <Field label="What members do" hint={`${form.subtitle.length}/200`}><textarea rows={2} className="input" aria-label="What members do" maxLength={200} value={form.subtitle} onChange={set("subtitle")} /></Field>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Field label="Length"><Select aria-label="Length" value={String(length)} onChange={set("durationDays")} options={[["7", "7 days"], ["14", "14 days"], ["21", "21 days"]]} /></Field>
              <Field label="Starts on"><input type="date" className="input" aria-label="Starts on" min={isNew ? today() : undefined} value={form.startDate} onChange={set("startDate")} /></Field>
              <Field label="Goal"><Select aria-label="Goal" value={form.goal} onChange={set("goal")} options={GOALS} /></Field>
              <Field label="Coins on completion" hint="0–200"><input type="number" min="0" max="200" className="input" aria-label="Coins on completion" value={form.rewardCoins} onChange={set("rewardCoins")} /></Field>
            </div>
          </>
        ) : (
          <>
            <ProgressBar value={ready} max={length} />
            <div className="grid gap-4 md:grid-cols-[230px_minmax(0,1fr)] md:gap-5">
              <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 md:mx-0 md:block md:max-h-[52vh] md:space-y-1 md:overflow-y-auto md:px-0 md:pr-1">
                {days.map((d, i) => {
                  const done = !dayProblem(d);
                  return (
                    <button key={d.dayNo} type="button" aria-current={i === index ? "step" : undefined} aria-label={`Day ${d.dayNo}, ${done ? "ready" : "not ready"}`} onClick={() => goToDay(i)}
                      className={cx("flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-left text-sm md:w-full md:border-0", i === index ? "border-theme-primary bg-theme-primary text-white" : "border-theme-border hover:bg-theme-surface-alt")}>
                      <span className="shrink-0 font-extrabold md:w-12">Day {d.dayNo}</span>
                      <span className={cx("hidden min-w-0 flex-1 truncate md:inline", !d.title && "italic opacity-60")}>{d.title || "Not filled in"}</span>
                      {done && <Check size={15} className={cx("shrink-0", i === index ? "text-white" : "text-theme-sparkle")} />}
                    </button>
                  );
                })}
              </div>
              <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="orange">Week {day.week}</Badge>
                  <span className="flex-1 text-sm text-theme-ink-muted">Day {day.dayNo} of {length}</span>
                  {index > 0 && !day.activities.length && days[index - 1].activities.length > 0 && (
                    <Button size="sm" tone="ghost" icon={Copy} onClick={() => patchDay({ activities: [...days[index - 1].activities] })}>Copy Day {index}'s activities</Button>
                  )}
                </div>
                <Field label="Day title"><input className="input" aria-label="Day title" value={day.title} onChange={(e) => patchDay({ title: e.target.value })} maxLength={80} placeholder="e.g. Build a protein-rich breakfast" /></Field>
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
                  <Field label="Video link" hint="YouTube link, or a direct .mp4 / .webm link."><input type="url" className="input" aria-label="Video link" value={day.videoUrl} onChange={(e) => patchDay({ videoUrl: e.target.value })} maxLength={300} placeholder="https://youtu.be/…" /></Field>
                  <Field label="Duration" hint="Optional"><input className="input" aria-label="Duration" value={day.duration} onChange={(e) => patchDay({ duration: e.target.value })} maxLength={6} placeholder="4:32" /></Field>
                </div>
                <Field label="Activities (2–3 recommended)" hint="Members tick these off on the website.">
                  <ListEditor key={day.dayNo} items={day.activities} onChange={(activities) => patchDay({ activities })} numbered max={MAX_ACTIVITIES} maxLength={120} placeholder="e.g. 30 g protein at breakfast" />
                </Field>
                <Field label="Assignment (leave empty for none)" hint="What members should photograph or film as proof."><textarea rows={2} className="input" aria-label="Assignment" value={day.assignment} onChange={(e) => patchDay({ assignment: e.target.value })} maxLength={300} placeholder="e.g. Share a photo of your high-protein breakfast." /></Field>
                <div className="flex justify-between gap-2">
                  <Button size="sm" tone="outline" icon={ChevronLeft} disabled={index === 0} onClick={() => goToDay(index - 1)}>Previous day</Button>
                  <Button size="sm" tone="outline" icon={ChevronRight} disabled={index === length - 1} onClick={() => goToDay(index + 1)}>Next day</Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      <ConfirmDialog open={asking} title="Close without saving?" message={canDraft ? "Your changes will be lost. To keep them, go back and choose “Save draft”." : "Your changes will be lost."} confirmLabel="Close without saving" onClose={() => setAsking(false)} onConfirm={onClose} />
    </Modal>
  );
}
