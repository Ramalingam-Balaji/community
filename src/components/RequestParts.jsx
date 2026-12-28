import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Clock, Gavel, Info, MessageSquareWarning, Undo2, WifiOff, XCircle } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { Badge, Button, ConfirmDialog, cx } from "./ui";
import { fmtDate, timeAgo } from "../utils/format";
import { DaysReview } from "./challengeDays";

export const TYPE_LABEL = { community: "New community", profile: "Community details", rules: "Rules", post: "Post", challenge: "Challenge", event: "Event", member: "Member" };
export const ACTION_LABEL = { create: "New", update: "Edit", delete: "Remove", remove: "Remove member", role: "Change role" };

export const REQUEST_STATUS = {
  pending: { label: "Waiting for approval", tone: "orange", icon: Clock },
  changes_requested: { label: "Changes requested", tone: "purple", icon: MessageSquareWarning },
  approved: { label: "Approved · live", tone: "green", icon: CheckCircle2 },
  rejected: { label: "Rejected", tone: "red", icon: XCircle },
  withdrawn: { label: "Withdrawn", tone: "gray", icon: Undo2 },
};

export function RequestStatusBadge({ status }) {
  const meta = REQUEST_STATUS[status] || REQUEST_STATUS.pending;
  return <Badge tone={meta.tone} dot>{meta.label}</Badge>;
}

/** Explains the approval rule above every form that changes public content. */
export function ApprovalNote({ children }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-theme-border-strong/40 bg-theme-surface-alt/70 px-3.5 py-2.5 text-sm text-theme-ink">
      <Info size={17} className="mt-0.5 shrink-0 text-theme-primary" />
      <span>{children || "Changes you send here go to the EatProtein admin team. Members see them on the website only after they are approved."}</span>
    </div>
  );
}

export function ApiErrorBanner() {
  const { apiState, refresh } = useLeader();
  if (!apiState.error) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <WifiOff size={18} className="shrink-0" />
      <span className="min-w-[200px] flex-1">{apiState.error} Live content and approval status can't be shown right now.</span>
      <Button size="sm" tone="danger-outline" onClick={refresh}>Try again</Button>
    </div>
  );
}

/** Banner for an item that already has a change waiting (or sent back). */
export function OpenRequestBanner({ request, onEdit }) {
  const { withdrawRequest, demoMode } = useLeader();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  if (!request) return null;
  const changes = request.status === "changes_requested";
  return (
    <div className={cx("rounded-2xl border px-4 py-3 text-sm", changes ? "border-violet-200 bg-violet-50 text-violet-900" : "border-theme-accent-border bg-theme-accent-soft/60 text-theme-ink")}>
      <div className="flex flex-wrap items-center gap-2">
        {changes ? <AlertTriangle size={17} className="shrink-0 text-violet-600" /> : <Clock size={17} className="shrink-0 text-theme-accent" />}
        <b className="min-w-[180px] flex-1">
          {changes ? "The admin asked for changes" : "A change is waiting for admin approval"} · sent {timeAgo(request.createdAt)}
        </b>
        {onEdit && <Button size="sm" tone="outline" onClick={() => onEdit(request)}>{changes ? "Fix and send again" : "Edit request"}</Button>}
        <Button size="sm" tone="ghost" icon={Undo2} onClick={() => setConfirm(true)}>Withdraw</Button>
        {demoMode && !changes && <Button size="sm" tone="outline" icon={Gavel} onClick={() => navigate(`/requests?open=${request.id}`)}>Review as admin</Button>}
      </div>
      {changes && request.adminNote && <p className="mt-1.5 rounded-lg bg-white/70 px-3 py-2">“{request.adminNote}” <span className="text-xs text-violet-700">— {request.reviewedBy}</span></p>}
      <ConfirmDialog
        open={confirm}
        title="Withdraw this request?"
        message="The admin will no longer see it. Nothing changes on the website."
        confirmLabel="Withdraw"
        onClose={() => setConfirm(false)}
        onConfirm={async () => {
          setConfirm(false);
          await withdrawRequest(request.id);
        }}
      />
    </div>
  );
}

const show = (v) => {
  if (v == null || v === "") return <span className="text-theme-ink-muted">—</span>;
  if (Array.isArray(v)) return v.length ? <ul className="list-disc space-y-0.5 pl-4">{v.map((x, i) => <li key={i}>{String(x)}</li>)}</ul> : <span className="text-theme-ink-muted">None</span>;
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
};

export const FIELD_LABEL = {
  title: "Title", shortTitle: "Short name", category: "Category", goal: "Goal", description: "Short description", about: "About",
  benefits: "What members get", welcomeMessage: "Welcome message", rules: "Rules", text: "Post text", tags: "Tags", imageUrl: "Image link",
  isPinned: "Pinned", subtitle: "Summary", durationDays: "Days", startDate: "Start date", rewardCoins: "Coins on completion",
  dailyTasks: "Daily tasks", type: "Type", mode: "Mode", date: "Date", startTime: "Starts", endTime: "Ends",
  location: "Venue", link: "Joining link", hostName: "Host", capacity: "Seats", memberName: "Member", role: "New role", reason: "Reason",
};

/** Before / after table of a request's fields. */
export function ChangeDiff({ request }) {
  const after = request.payload || {};
  const before = request.before || {};
  const keys = Object.keys(after).filter((k) => !k.startsWith("_") && k !== "days" && k !== "rewardPoints"); // days: listed below; rewardPoints: retired, may be in old requests
  if (request.action === "delete") {
    return <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">Remove “{before.title || request.summary}” from the website.</p>;
  }
  return (
    <>
    {/* Phones: one block per field */}
    <div className="divide-y divide-theme-border overflow-hidden rounded-xl border border-theme-border sm:hidden">
      {keys.map((k) => {
        const changed = JSON.stringify(before[k]) !== JSON.stringify(after[k]);
        return (
          <div key={k} className="space-y-1.5 px-3 py-2.5 text-sm">
            <div className="text-xs font-bold uppercase tracking-wide text-theme-ink-muted">{FIELD_LABEL[k] || k}</div>
            {request.before && (
              <div className="rounded-lg bg-theme-surface-alt/60 px-2.5 py-1.5">
                <span className="block text-[11px] font-bold text-theme-ink-muted">Now on the website</span>
                {show(before[k])}
              </div>
            )}
            <div className={cx("rounded-lg px-2.5 py-1.5", request.before && changed ? "bg-theme-sparkle-soft/70 font-semibold" : request.before && "bg-theme-surface-alt/30")}>
              {request.before && <span className="block text-[11px] font-bold text-theme-ink-muted">Proposed</span>}
              {show(after[k])}
            </div>
          </div>
        );
      })}
    </div>
    <div className="hidden overflow-hidden rounded-xl border border-theme-border sm:block">
      <table className="w-full text-sm">
        <thead className="bg-theme-surface-alt/60">
          <tr>
            <th className="th w-36">Field</th>
            {request.before && <th className="th">Now on the website</th>}
            <th className="th">{request.before ? "Proposed" : "Details"}</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => {
            const changed = JSON.stringify(before[k]) !== JSON.stringify(after[k]);
            return (
              <tr key={k} className="border-t border-theme-border align-top">
                <td className="td font-semibold text-theme-ink-muted">{FIELD_LABEL[k] || k}</td>
                {request.before && <td className="td">{show(before[k])}</td>}
                <td className={cx("td", request.before && changed && "bg-theme-sparkle-soft/60 font-semibold")}>{show(after[k])}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    {after.days?.length > 0 && (
      <div className="mt-4">
        <h4 className="mb-2 text-sm font-extrabold">Day content ({after.days.length} days)</h4>
        <DaysReview days={after.days} before={request.before ? before.days || [] : undefined} />
      </div>
    )}
    </>
  );
}

/**
 * Demo mode only (no backend): lets whoever is presenting play the EatProtein
 * admin, so the whole flow can be shown. In production the admin panel does this.
 */
export function DemoAdminPanel({ request }) {
  const { reviewRequest } = useLeader();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (request.status !== "pending") return null;
  const decide = async (decision) => {
    setBusy(true);
    const ok = await reviewRequest(request.id, decision, note.trim());
    setBusy(false);
    if (ok) setNote("");
  };
  return (
    <div className="rounded-2xl border border-dashed border-violet-300 bg-violet-50/60 p-3 sm:p-4">
      <div className="flex items-center gap-2 text-sm font-extrabold text-violet-900">
        <Gavel size={16} className="shrink-0" /> Demo: play the EatProtein admin
      </div>
      <p className="mt-1 text-xs text-violet-800">There is no admin panel connected, so decide here to see what the ambassador sees next. A note is needed to ask for changes or reject.</p>
      <textarea rows={2} className="input mt-2" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the ambassador, e.g. Please add the meeting link" />
      <div className="mt-2 flex flex-wrap gap-2 [&>button]:flex-1 sm:[&>button]:flex-none">
        <Button size="sm" tone="success" icon={CheckCircle2} disabled={busy} onClick={() => decide("approve")}>Approve</Button>
        <Button size="sm" tone="outline" icon={MessageSquareWarning} disabled={busy || !note.trim()} onClick={() => decide("changes")}>Ask for changes</Button>
        <Button size="sm" tone="danger-outline" icon={XCircle} disabled={busy || !note.trim()} onClick={() => decide("reject")}>Reject</Button>
      </div>
    </div>
  );
}

export function RequestTimeline({ request }) {
  return (
    <ol className="space-y-2 text-sm">
      {request.history.map((h, i) => (
        <li key={i} className="flex gap-2">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-theme-primary" />
          <span className="min-w-0 break-words">
            <b>{REQUEST_STATUS[h.status]?.label || h.status}</b> · {h.by} · <span className="text-theme-ink-muted">{fmtDate(h.at, true)}</span>
            {h.note && <span className="block text-theme-ink-muted">“{h.note}”</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
