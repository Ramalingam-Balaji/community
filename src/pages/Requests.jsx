import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, ClipboardCheck, RefreshCw, Undo2 } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { Badge, Button, Card, DataTable, Modal, PageHeader, SearchInput, Select, Tabs } from "../components/ui";
import { ACTION_LABEL, ApiErrorBanner, ChangeDiff, DemoAdminPanel, REQUEST_STATUS, RequestStatusBadge, RequestTimeline, TYPE_LABEL } from "../components/RequestParts";
import { useTab } from "../utils/hooks";
import { fmtDate, timeAgo } from "../utils/format";

const FIX_ROUTE = { profile: "/community", rules: "/community?tab=rules", post: "/posts?tab=waiting", challenge: "/challenges", event: "/events", member: "/members" };

function RequestDetail({ request, onClose }) {
  const { withdrawRequest, demoMode } = useLeader();
  const navigate = useNavigate();
  const open = ["pending", "changes_requested"].includes(request.status);
  return (
    <Modal open onClose={onClose} size="lg" title={request.summary} sub={`${request.type === "community" ? TYPE_LABEL.community : `${TYPE_LABEL[request.type]} · ${ACTION_LABEL[request.action]}`} · sent ${fmtDate(request.createdAt, true)}`}
      footer={<>
        {open && <Button tone="ghost" icon={Undo2} onClick={async () => { await withdrawRequest(request.id); onClose(); }}>Withdraw</Button>}
        <span className="hidden flex-1 sm:block" />
        {request.status === "changes_requested" && <Button icon={ArrowRight} onClick={() => navigate(request.type === "community" ? `/community/new?edit=${request.id}` : FIX_ROUTE[request.type])}>Go and fix it</Button>}
        <Button tone="outline" onClick={onClose}>Close</Button>
      </>}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2"><RequestStatusBadge status={request.status} />{request.reviewedBy && <span className="text-sm text-theme-ink-muted">by {request.reviewedBy}, {timeAgo(request.reviewedAt)}</span>}</div>
        {request.adminNote && <p className="rounded-xl bg-violet-50 px-3 py-2 text-sm text-violet-900"><b>Admin's note:</b> “{request.adminNote}”</p>}
        {request.note && <p className="rounded-xl bg-theme-surface px-3 py-2 text-sm"><b>Your note:</b> {request.note}</p>}
        {demoMode && <DemoAdminPanel request={request} />}
        <ChangeDiff request={request} />
        <div>
          <h4 className="mb-2 text-sm font-extrabold">History</h4>
          <RequestTimeline request={request} />
        </div>
      </div>
    </Modal>
  );
}

export default function Requests() {
  const { requests, refresh, apiState, demoMode } = useLeader();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useTab("all");
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState(null);
  const opened = requests.find((r) => r.id === openId);

  // Links like /requests?open=<id> open that request's details.
  useEffect(() => {
    const id = params.get("open");
    if (!id) return;
    setOpenId(id);
    const next = new URLSearchParams(params);
    next.delete("open");
    setParams(next, { replace: true });
  }, [params, setParams]);

  const count = (s) => requests.filter((r) => r.status === s).length;
  const rows = useMemo(
    () => requests.filter((r) => (tab === "all" || r.status === tab) && (type === "all" || r.type === type) && r.summary.toLowerCase().includes(q.toLowerCase())),
    [requests, tab, type, q]
  );

  const columns = [
    { key: "summary", label: "Change", render: (r) => <span><b className="block">{r.summary}</b><span className="text-xs text-theme-ink-muted">{TYPE_LABEL[r.type]}</span></span> },
    { key: "action", label: "Kind", render: (r) => <Badge tone="gray">{ACTION_LABEL[r.action]}</Badge> },
    { key: "createdAt", label: "Sent", sortable: true, render: (r) => timeAgo(r.createdAt) },
    { key: "status", label: "Status", render: (r) => <RequestStatusBadge status={r.status} /> },
    { key: "adminNote", label: "Admin's note", wide: true, render: (r) => <span className="line-clamp-2 max-w-[260px] text-sm text-theme-ink-muted">{r.adminNote || "—"}</span> },
  ];

  return (
    <>
      <PageHeader title="Approval" highlight="Requests" sub="Every public change you send, and what the admin decided." actions={<Button tone="outline" icon={RefreshCw} onClick={refresh} disabled={apiState.loading}>Refresh</Button>} />
      <ApiErrorBanner />
      <Card className="mb-4 flex items-start gap-3 p-4 text-sm sm:items-center sm:gap-4">
        <ClipboardCheck size={22} className="shrink-0 text-theme-primary" />
        <span className="min-w-0 flex-1">
          You send a change → the EatProtein admin checks it → once approved it shows on the website. If the admin asks for changes, fix it and send it again.
          {demoMode && <b className="mt-1 block text-violet-800">Demo mode: open a request that's waiting and use “Play the admin” to approve it, ask for changes or reject it.</b>}
        </span>
      </Card>
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={[["all", "All", requests.length], ...Object.keys(REQUEST_STATUS).map((s) => [s, REQUEST_STATUS[s].label, count(s)])]} />
      <Card>
        <div className="flex flex-wrap gap-2 p-3 sm:gap-3 sm:p-4">
          <SearchInput value={q} onChange={setQ} placeholder="Search requests" className="w-full sm:w-auto sm:min-w-[220px] sm:flex-1" />
          <Select value={type} onChange={setType} aria-label="Filter by kind" options={[["all", "All kinds"], ...Object.entries(TYPE_LABEL)]} className="w-full sm:w-48" />
        </div>
        <DataTable columns={columns} rows={rows} empty="No requests here." onRowClick={(r) => setOpenId(r.id)} />
      </Card>
      {opened && <RequestDetail request={opened} onClose={() => setOpenId(null)} />}
    </>
  );
}
