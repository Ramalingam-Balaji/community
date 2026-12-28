import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Clock, MessageSquareWarning, Pencil, Plus, Undo2, UsersRound, XCircle } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { Badge, Button, Card, ConfirmDialog, cx } from "./ui";
import { RequestStatusBadge } from "./RequestParts";
import { fmtNum, timeAgo } from "../utils/format";

const REJECTED_SHOWN_FOR = 14 * 24 * 60 * 60 * 1000;

/** New communities that are not live: waiting, sent back, or rejected in the last two weeks. */
function unfinished(requests) {
  const added = requests.filter((r) => r.type === "community");
  return added.filter((r) => {
    if (["pending", "changes_requested"].includes(r.status)) return true;
    if (r.status !== "rejected" || Date.now() - new Date(r.reviewedAt).getTime() > REJECTED_SHOWN_FOR) return false;
    // Sent again since then: only the newer one counts.
    return !added.some((x) => x.communityId === r.communityId && x.createdAt > r.createdAt);
  });
}

function LiveCard({ id }) {
  const { communityInfo, communityId, setCommunityId, leader } = useLeader();
  const c = communityInfo(id);
  if (!c) return null;
  const selected = id === communityId;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => setCommunityId(id)}
      className={cx("flex min-w-0 flex-col rounded-2xl bg-gradient-to-br from-theme-primary-deep to-theme-primary p-4 text-left text-white shadow-card transition hover:brightness-110", selected && "ring-2 ring-theme-sparkle ring-offset-2")}
    >
      <span className="flex w-full flex-wrap items-center justify-between gap-2">
        <Badge tone="green">{c.category}</Badge>
        <span className="flex items-center gap-1 text-xs font-bold text-white/90"><CheckCircle2 size={14} /> Live on website</span>
      </span>
      <span className="mt-2 block w-full break-words text-lg font-extrabold leading-tight">{c.title}</span>
      <span className="mt-1 line-clamp-2 w-full break-words text-sm text-white/80">{c.description}</span>
      <span className="mt-auto flex w-full items-center justify-between gap-2 pt-3 text-xs font-bold text-white/80">
        <span className="flex items-center gap-1.5"><UsersRound size={14} /> {fmtNum(c.membersCount)} {c.membersCount === 1 ? "member" : "members"}</span>
        {leader.communityIds.length > 1 && <span>{selected ? "Open now" : "Open"}</span>}
      </span>
    </button>
  );
}

function RequestCard({ request }) {
  const { withdrawRequest, demoMode, toast } = useLeader();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const { status, payload } = request;
  const Icon = { pending: Clock, changes_requested: MessageSquareWarning, rejected: XCircle }[status];
  return (
    <Card className="flex min-w-0 flex-col border-dashed p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone="gray">{payload.category}</Badge>
        <RequestStatusBadge status={status} />
      </div>
      <h3 className="mt-2 break-words text-lg font-extrabold leading-tight">{payload.title}</h3>
      <p className="mt-1 line-clamp-2 break-words text-sm text-theme-ink-muted">{payload.description}</p>
      <p className="mt-2 flex items-start gap-1.5 break-words text-xs text-theme-ink-muted">
        <Icon size={14} className="mt-0.5 shrink-0" />
        <span className="min-w-0">{status === "pending" ? `Sent ${timeAgo(request.createdAt)}. It goes live once the admin approves it.` : `Admin's note: “${request.adminNote}”`}</span>
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-3">
        <Button size="sm" tone={status === "pending" ? "outline" : "primary"} icon={Pencil} onClick={() => navigate(`/community/new?${status === "rejected" ? "from" : "edit"}=${request.id}`)}>
          {status === "pending" ? "Edit request" : status === "rejected" ? "Edit and send as new" : "Fix and send again"}
        </Button>
        {status !== "rejected" && <Button size="sm" tone="ghost" icon={Undo2} onClick={() => setConfirm(true)}>Withdraw</Button>}
        {demoMode && status === "pending" && <Button size="sm" tone="outline" onClick={() => navigate(`/requests?open=${request.id}`)}>Review as admin</Button>}
      </div>
      <ConfirmDialog
        open={confirm}
        title="Withdraw this new community?"
        message="The admin will no longer see it, and the community won't be created."
        confirmLabel="Withdraw"
        onClose={() => setConfirm(false)}
        onConfirm={async () => {
          setConfirm(false);
          await withdrawRequest(request.id).catch((e) => toast(e.message, "error"));
        }}
      />
    </Card>
  );
}

/** The ambassador's communities, live and waiting for approval. */
export default function CommunityCards() {
  const { leader, requests } = useLeader();
  const navigate = useNavigate();
  return (
    <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {leader.communityIds.map((id) => <LiveCard key={id} id={id} />)}
      {unfinished(requests).map((r) => <RequestCard key={r.id} request={r} />)}
      <button type="button" onClick={() => navigate("/community/new")} className="flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-theme-border-strong/50 bg-white p-4 text-center font-extrabold text-theme-primary transition hover:border-theme-primary hover:bg-theme-surface-alt">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-theme-sparkle-soft"><Plus size={20} /></span>
        Add New Community
        <span className="text-xs font-semibold text-theme-ink-muted">Fill in the details and rules, then send it for approval</span>
      </button>
    </div>
  );
}
