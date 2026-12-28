import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListChecks, Plus, Send } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { Button, Card, Field, PageHeader, Tabs } from "../components/ui";
import { ApiErrorBanner, ApprovalNote, OpenRequestBanner } from "../components/RequestParts";
import { CardPreview, PROFILE_FIELDS, ProfileFields, validateProfile } from "../components/CommunityForm";
import CommunityCards from "../components/CommunityCards";
import ListEditor from "../components/ListEditor";
import { useTab } from "../utils/hooks";

const pick = (obj, keys) => Object.fromEntries(keys.map((k) => [k, obj[k]]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function DetailsForm() {
  const { community, openRequestFor, submitChange, editRequest } = useLeader();
  const open = openRequestFor("profile");
  const current = useMemo(() => pick(community, PROFILE_FIELDS), [community]);
  const [form, setForm] = useState(current);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Start from the waiting request if there is one, else from what is live.
  useEffect(() => {
    setForm(open ? { ...current, ...open.payload } : current);
    setNote(open?.note || "");
    // Only when the live data or the request really changes (not on every poll).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(current), open?.id, open?.updatedAt]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));
  const changed = PROFILE_FIELDS.filter((k) => !same(form[k], current[k]));

  const submit = async () => {
    setError("");
    const clean = { ...form, benefits: form.benefits.map((b) => b.trim()).filter(Boolean) };
    const err = validateProfile(clean);
    if (err) return setError(err);
    const keys = PROFILE_FIELDS.filter((k) => !same(clean[k], current[k]));
    if (!keys.length) return setError("Nothing has changed yet.");
    const payload = pick(clean, keys);
    const before = pick(current, keys);
    setBusy(true);
    try {
      const summary = `Updated community details (${keys.length} field${keys.length > 1 ? "s" : ""})`;
      if (open) await editRequest(open.id, { payload, summary, note });
      else await submitChange({ type: "profile", action: "update", summary, payload, before, note });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <Card className="min-w-0 space-y-4 p-4 sm:p-5">
        <ApprovalNote />
        <OpenRequestBanner request={open} />
        <ProfileFields form={form} set={set} note={note} setNote={setNote} />
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center gap-3 [&>button]:flex-1 sm:[&>button]:flex-none">
          <Button icon={Send} onClick={submit} disabled={busy}>{busy ? "Sending…" : open ? "Update request" : "Send for approval"}</Button>
          <Button tone="ghost" onClick={() => setForm(current)} disabled={!changed.length}>Undo my changes</Button>
          {changed.length > 0 && <span className="text-sm text-theme-ink-muted">{changed.length} field{changed.length > 1 ? "s" : ""} changed</span>}
        </div>
      </Card>

      <CardPreview form={form} membersCount={community.membersCount} />
    </div>
  );
}

function RulesForm() {
  const { community, openRequestFor, submitChange, editRequest } = useLeader();
  const open = openRequestFor("rules");
  const [rules, setRules] = useState(community.rules);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRules(open ? open.payload.rules : community.rules);
    setNote(open?.note || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(community.rules), open?.id, open?.updatedAt]);

  const submit = async () => {
    setError("");
    const clean = rules.map((r) => r.trim()).filter(Boolean);
    if (clean.length < 3) return setError("Keep at least 3 rules.");
    if (same(clean, community.rules)) return setError("The rules haven't changed.");
    setBusy(true);
    try {
      const summary = `Updated community rules (${clean.length} rules)`;
      if (open) await editRequest(open.id, { payload: { rules: clean }, summary, note });
      else await submitChange({ type: "rules", action: "update", summary, payload: { rules: clean }, before: { rules: community.rules }, note });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="max-w-3xl space-y-4 p-4 sm:p-5">
      <ApprovalNote>Members see these rules on the community page. New rules apply once the admin approves them.</ApprovalNote>
      <OpenRequestBanner request={open} />
      <ListEditor items={rules} onChange={setRules} numbered max={12} placeholder="Add a rule, e.g. No medical diagnosis in posts" />
      <Field label="Note for the admin (optional)"><input className="input" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-3 [&>button]:flex-1 sm:[&>button]:flex-none">
        <Button icon={Send} onClick={submit} disabled={busy}>{busy ? "Sending…" : open ? "Update request" : "Send for approval"}</Button>
        <Button tone="ghost" onClick={() => setRules(community.rules)}>Reset to live rules</Button>
      </div>
    </Card>
  );
}

export default function CommunityProfile() {
  const { community, communityId } = useLeader();
  const navigate = useNavigate();
  const [tab, setTab] = useTab("details");
  return (
    <>
      <PageHeader
        title="My"
        highlight="Communities"
        sub="The communities you run, and new ones waiting for approval."
        actions={<Button icon={Plus} onClick={() => navigate("/community/new")}>Add New Community</Button>}
      />
      <ApiErrorBanner />
      <CommunityCards />
      {community && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words text-lg font-extrabold sm:text-xl">{community.title}</h2>
              <p className="text-sm text-theme-ink-muted">Its name, description, benefits and rules on the website.</p>
            </div>
            <Tabs value={tab} onChange={setTab} tabs={[["details", "Details"], ["rules", "Rules"]]} />
          </div>
          {tab === "details" ? <DetailsForm key={communityId} /> : <RulesForm key={communityId} />}
          {tab === "rules" && <p className="mt-3 flex items-center gap-1.5 text-xs text-theme-ink-muted"><ListChecks size={14} /> Tip: short, clear rules are easier to follow and to moderate.</p>}
        </>
      )}
    </>
  );
}
