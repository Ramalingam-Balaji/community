import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { NEW_COMMUNITY } from "../data/seed";
import { Button, Card, EmptyState, PageHeader, Tabs } from "../components/ui";
import { ApiErrorBanner, ApprovalNote } from "../components/RequestParts";
import { CardPreview, ProfileFields, validateProfile } from "../components/CommunityForm";
import ListEditor from "../components/ListEditor";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** `request`: a sent one to edit (`editing`), or a rejected one to start from. */
function NewCommunityForm({ request, editing }) {
  const { submitCommunity, editRequest } = useLeader();
  const navigate = useNavigate();
  const [start] = useState(() => ({ ...NEW_COMMUNITY, ...request?.payload }));
  const [form, setForm] = useState(start);
  const [note, setNote] = useState(request?.note || "");
  const [tab, setTab] = useState("details");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));
  const go = (t) => {
    setError("");
    setTab(t);
    window.scrollTo(0, 0);
  };

  const next = () => {
    const err = validateProfile(form);
    if (err) return setError(err);
    go("rules");
  };

  const submit = async () => {
    const err = validateProfile(form);
    if (err) {
      setTab("details");
      return setError(err);
    }
    const tidy = (list) => list.map((x) => x.trim()).filter(Boolean);
    const payload = { ...form, title: form.title.trim(), benefits: tidy(form.benefits), rules: tidy(form.rules) };
    if (payload.rules.length < 3) return setError("Keep at least 3 rules.");
    setError("");
    setBusy(true);
    try {
      if (editing) await editRequest(request.id, { payload, summary: `New community: ${payload.title}`, note });
      else await submitCommunity({ payload, note });
      navigate("/community");
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const errorLine = error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>;
  const cancel = () => {
    if ((same(form, start) && note === (request?.note || "")) || window.confirm("Leave without sending? What you typed is lost.")) navigate("/community");
  };

  return (
    <>
      <Tabs className="mb-4" value={tab} onChange={go} tabs={[["details", "1. Details"], ["rules", "2. Rules"]]} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="min-w-0 space-y-4 p-4 sm:p-5">
          <ApprovalNote>Your new community goes to the EatProtein admin team. It appears here and on the website once they approve it.</ApprovalNote>
          {request?.adminNote && <p className="break-words rounded-xl bg-violet-50 px-3 py-2 text-sm text-violet-900"><b>Admin's note:</b> “{request.adminNote}”</p>}
          {tab === "details" ? (
            <>
              <ProfileFields form={form} set={set} note={note} setNote={setNote} noteHint="Why this community is needed. Only the admin sees it." />
              {errorLine}
              <div className="flex flex-wrap gap-3 [&>button]:flex-1 sm:[&>button]:flex-none">
                <Button onClick={next}>Next: Rules <ArrowRight size={16} /></Button>
                <Button tone="ghost" onClick={cancel}>Cancel</Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-theme-ink-muted">Members see these rules on the community page. Change them to suit your community.</p>
              <ListEditor items={form.rules} onChange={set("rules")} numbered max={12} placeholder="Add a rule, e.g. No medical diagnosis in posts" />
              {errorLine}
              <div className="flex flex-wrap gap-3 [&>button]:flex-1 sm:[&>button]:flex-none">
                <Button icon={Send} onClick={submit} disabled={busy}>{busy ? "Sending…" : editing ? "Update request" : "Send for approval"}</Button>
                <Button tone="outline" icon={ArrowLeft} onClick={() => go("details")} disabled={busy}>Back to details</Button>
              </div>
            </>
          )}
        </Card>
        <CardPreview form={form} membersCount={1} />
      </div>
    </>
  );
}

export default function NewCommunity() {
  const { requests, apiState } = useLeader();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get("edit");
  const id = editId || params.get("from");
  // Kept from the first moment it is found, so a refresh never clears what is being typed.
  const found = requests.find((r) => r.id === id && r.type === "community");
  const [first, setFirst] = useState(null);
  if (found && first?.id !== id) setFirst(found);
  const request = id && first?.id === id ? first : null;
  const editable = !editId || ["pending", "changes_requested"].includes(request?.status);

  return (
    <>
      <PageHeader
        title={editId ? "Edit" : "Add New"}
        highlight="Community"
        sub="Fill in the details and rules, then send it to the admin for approval."
        actions={<Button tone="outline" icon={ArrowLeft} onClick={() => navigate("/community")}>My communities</Button>}
      />
      <ApiErrorBanner />
      {!id || (request && editable) ? (
        <NewCommunityForm key={id || "new"} request={request} editing={Boolean(editId)} />
      ) : (
        <Card><EmptyState text={apiState.loading && !request ? "Loading…" : "This request can't be edited any more. Go back to see your communities."} /></Card>
      )}
    </>
  );
}
