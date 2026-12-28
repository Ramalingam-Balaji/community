import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Clock, EyeOff, Flag, MessageSquarePlus, Pencil, Pin, PinOff, ShieldCheck, Trash2 } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { POST_CATEGORIES } from "../data/seed";
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Modal, PageHeader, Select, StatusBadge, Tabs, Toggle } from "../components/ui";
import { ACTION_LABEL, ApiErrorBanner, ApprovalNote, OpenRequestBanner, RequestStatusBadge } from "../components/RequestParts";
import { useTab } from "../utils/hooks";
import { fmtDate, timeAgo } from "../utils/format";

const emptyPost = { title: "", category: "Tips", text: "", tags: "", imageUrl: "", isPinned: false };
const POST_FIELDS = ["title", "category", "text", "tags", "imageUrl", "isPinned"];

const toForm = (p) => ({ ...emptyPost, ...p, tags: (p.tags || []).join(", ") });
const fromForm = (f) => ({
  title: f.title.trim(),
  category: f.category,
  text: f.text.trim(),
  tags: f.tags.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean).slice(0, 6),
  imageUrl: f.imageUrl.trim(),
  isPinned: Boolean(f.isPinned),
});
const pick = (o) => Object.fromEntries(POST_FIELDS.map((k) => [k, o[k]]));

/** Create a post, edit a live one, or fix a request the admin sent back. */
function PostEditor({ open, onClose, post, request }) {
  const { submitChange, editRequest } = useLeader();
  const [form, setForm] = useState(emptyPost);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (request) setForm(toForm(request.payload));
    else if (post) setForm(toForm(post));
    else setForm(emptyPost);
  }, [open, post, request]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e }));

  const submit = async () => {
    setError("");
    const p = fromForm(form);
    if (p.text.length < 20) return setError("Write at least 20 characters.");
    if (p.imageUrl && !/^https:\/\//i.test(p.imageUrl)) return setError("The image link must start with https://");
    setBusy(true);
    try {
      const label = p.title || p.text.slice(0, 50);
      if (request) {
        await editRequest(request.id, { payload: p, summary: `${request.action === "create" ? "New post" : "Edit post"}: ${label}` });
      } else if (post) {
        await submitChange({ type: "post", action: "update", targetId: post.id, summary: `Edit post: ${label}`, payload: p, before: pick(post) });
      } else {
        await submitChange({ type: "post", action: "create", summary: `New post: ${label}`, payload: p });
      }
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={request ? "Fix and send again" : post ? "Edit post" : "New post"} sub="Posted as you, under the Protein Ambassador badge."
      footer={<><Button tone="outline" onClick={onClose}>Cancel</Button><Button icon={MessageSquarePlus} onClick={submit} disabled={busy}>{busy ? "Sending…" : "Send for approval"}</Button></>}>
      <div className="space-y-4">
        <ApprovalNote />
        {request?.adminNote && <p className="rounded-xl bg-violet-50 px-3 py-2 text-sm text-violet-900">Admin: “{request.adminNote}”</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
          <Field label="Title (optional)"><input className="input" maxLength={100} value={form.title} onChange={set("title")} placeholder="e.g. This week's protein tip" /></Field>
          <Field label="Category"><Select value={form.category} onChange={set("category")} options={POST_CATEGORIES} /></Field>
        </div>
        <Field label="Post" hint={`${form.text.length}/2000`}><textarea rows={6} className="input" maxLength={2000} value={form.text} onChange={set("text")} placeholder="Share a tip, an update or a question for your members…" /></Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Tags" hint="Comma separated, up to 6."><input className="input" value={form.tags} onChange={set("tags")} placeholder="Protein, Breakfast" /></Field>
          <Field label="Image link (optional)"><input className="input" type="url" inputMode="url" value={form.imageUrl} onChange={set("imageUrl")} placeholder="https://…" /></Field>
        </div>
        <Toggle checked={form.isPinned} onChange={(v) => setForm((f) => ({ ...f, isPinned: v }))} label="Pin to the top of the community feed" />
      </div>
    </Modal>
  );
}

function PostCard({ post, children }) {
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="teal">{post.category}</Badge>
        {post.isPinned && <Badge tone="orange"><Pin size={11} /> Pinned</Badge>}
        <span className="flex-1" />
        {children}
      </div>
      {post.title && <h3 className="mt-2 break-words font-extrabold">{post.title}</h3>}
      <p className="mt-1 whitespace-pre-line break-words text-sm text-theme-ink">{post.text}</p>
      {post.imageUrl && <img src={post.imageUrl} alt="" loading="lazy" className="mt-3 max-h-56 w-full rounded-xl object-cover sm:w-auto" />}
      {post.tags?.length > 0 && <p className="mt-2 break-words text-xs font-semibold text-theme-primary">{post.tags.map((t) => `#${t}`).join(" ")}</p>}
    </Card>
  );
}

function LivePosts({ onEdit }) {
  const { live, openRequestFor, submitChange, toast } = useLeader();
  const [removing, setRemoving] = useState(null);
  const togglePin = async (p) => {
    try {
      await submitChange({ type: "post", action: "update", targetId: p.id, summary: `${p.isPinned ? "Unpin" : "Pin"} post: ${p.title || p.text.slice(0, 40)}`, payload: { isPinned: !p.isPinned }, before: { isPinned: p.isPinned } });
    } catch (e) {
      toast(e.message, "error");
    }
  };
  if (!live.posts.length) return <Card><EmptyState icon={MessageSquarePlus} text="None of your posts are live yet. Create one; it appears after admin approval." /></Card>;
  return (
    <div className="space-y-3">
      {live.posts.map((p) => {
        const open = openRequestFor("post", p.id);
        return (
          <div key={p.id} className="space-y-2">
            <PostCard post={p}>
              <span className="text-xs text-theme-ink-muted">Live since {fmtDate(p.approvedAt)}</span>
              {!open && (
                <>
                  <Button size="sm" tone="ghost" icon={p.isPinned ? PinOff : Pin} onClick={() => togglePin(p)}>{p.isPinned ? "Unpin" : "Pin"}</Button>
                  <Button size="sm" tone="ghost" icon={Pencil} onClick={() => onEdit({ post: p })}>Edit</Button>
                  <Button size="sm" tone="ghost" icon={Trash2} onClick={() => setRemoving(p)}>Remove</Button>
                </>
              )}
            </PostCard>
            <OpenRequestBanner request={open} onEdit={(r) => onEdit({ request: r })} />
          </div>
        );
      })}
      <ConfirmDialog open={Boolean(removing)} title="Remove this post from the website?" message="The admin approves the removal first. Until then the post stays live." confirmLabel="Send removal"
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          const p = removing;
          setRemoving(null);
          try {
            await submitChange({ type: "post", action: "delete", targetId: p.id, summary: `Remove post: ${p.title || p.text.slice(0, 40)}`, payload: {}, before: { title: p.title || p.text.slice(0, 60) } });
          } catch (e) {
            toast(e.message, "error");
          }
        }} />
    </div>
  );
}

function WaitingPosts({ onEdit }) {
  const { requests, withdrawRequest } = useLeader();
  const list = requests.filter((r) => r.type === "post" && ["pending", "changes_requested", "rejected"].includes(r.status) && r.action !== "delete");
  if (!list.length) return <Card><EmptyState icon={Clock} text="Nothing waiting. New posts and edits show here until the admin replies." /></Card>;
  return (
    <div className="space-y-3">
      {list.map((r) => (
        <PostCard key={r.id} post={{ ...r.payload, tags: r.payload.tags || [] }}>
          <Badge tone="gray">{ACTION_LABEL[r.action]}</Badge>
          <RequestStatusBadge status={r.status} />
          <span className="text-xs text-theme-ink-muted">{timeAgo(r.updatedAt)}</span>
          {r.status !== "rejected" && <Button size="sm" tone="ghost" icon={Pencil} onClick={() => onEdit({ request: r })}>Edit</Button>}
          {r.status !== "rejected" && <Button size="sm" tone="ghost" onClick={() => withdrawRequest(r.id)}>Withdraw</Button>}
        </PostCard>
      ))}
      {list.some((r) => r.adminNote) && <p className="text-xs text-theme-ink-muted">Open “Approval Requests” to read the admin's notes.</p>}
    </div>
  );
}

function ReportedPosts() {
  const { local, updateLocal, addActivity, toast } = useLeader();
  const set = (r, status, msg) => {
    updateLocal("reports", (list) => list.map((x) => (x.id === r.id ? { ...x, status } : x)));
    addActivity(`${msg}: post by ${r.memberName}`);
    toast(msg);
  };
  if (!local.reports.length) return <Card><EmptyState icon={ShieldCheck} text="No reports. Your community is in good shape." /></Card>;
  return (
    <div className="space-y-3">
      <ApprovalNote>Hiding a reported post works right away, to keep members safe. The admin team sees every hidden post and can restore it.</ApprovalNote>
      {local.reports.map((r) => (
        <Card key={r.id} className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Flag size={16} className="shrink-0 text-red-500" />
            <b className="text-sm">{r.reason}</b>
            <Badge tone="red">{r.count} report{r.count > 1 ? "s" : ""}</Badge>
            <span className="flex-1" />
            <StatusBadge status={r.status} />
          </div>
          <blockquote className="mt-2 break-words rounded-xl border-l-4 border-theme-accent bg-theme-accent-soft/50 px-3 py-2 text-sm">“{r.excerpt}”</blockquote>
          <p className="mt-1 text-xs text-theme-ink-muted">By {r.memberName} · {timeAgo(r.createdAt)}</p>
          {r.status === "open" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" tone="danger" icon={EyeOff} onClick={() => set(r, "hidden", "Post hidden")}>Hide post</Button>
              <Button size="sm" tone="outline" onClick={() => set(r, "kept", "Report dismissed")}>Keep post</Button>
            </div>
          )}
          {r.status === "hidden" && <Button className="mt-3" size="sm" tone="outline" onClick={() => set(r, "open", "Post restored")}>Restore post</Button>}
        </Card>
      ))}
    </div>
  );
}

export default function Posts() {
  const { requests, live, local } = useLeader();
  const [tab, setTab] = useTab("live");
  const [params, setParams] = useSearchParams();
  const [editor, setEditor] = useState(null); // { post?, request? } or {} for new

  useEffect(() => {
    if (params.get("new")) {
      setEditor({});
      const next = new URLSearchParams(params);
      next.delete("new");
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const waiting = requests.filter((r) => r.type === "post" && ["pending", "changes_requested"].includes(r.status)).length;
  return (
    <>
      <PageHeader title="Posts" highlight="& Moderation" sub="Announcements and tips from you, plus reported member posts." actions={<Button icon={MessageSquarePlus} onClick={() => setEditor({})}>New post</Button>} />
      <ApiErrorBanner />
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={[["live", "Live on website", live.posts.length], ["waiting", "Waiting for approval", waiting], ["reported", "Reported", local.reports.filter((r) => r.status === "open").length]]} />
      {tab === "live" && <LivePosts onEdit={setEditor} />}
      {tab === "waiting" && <WaitingPosts onEdit={setEditor} />}
      {tab === "reported" && <ReportedPosts />}
      <PostEditor open={Boolean(editor)} onClose={() => setEditor(null)} post={editor?.post} request={editor?.request} />
    </>
  );
}
