import { useEffect, useMemo, useState } from "react";
import { Eye, ListChecks, Send, UsersRound } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { CATEGORIES, GOALS } from "../data/seed";
import { Badge, Button, Card, Field, PageHeader, Select, Tabs } from "../components/ui";
import { ApiErrorBanner, ApprovalNote, OpenRequestBanner } from "../components/RequestParts";
import ListEditor from "../components/ListEditor";
import { useTab } from "../utils/hooks";
import { fmtNum } from "../utils/format";

const PROFILE_FIELDS = ["title", "shortTitle", "category", "goal", "description", "about", "benefits", "welcomeMessage"];
const pick = (obj, keys) => Object.fromEntries(keys.map((k) => [k, obj[k]]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function validateProfile(f) {
  if (f.title.trim().length < 4) return "The community name needs at least 4 characters.";
  if (f.shortTitle.trim().length < 3) return "The short name needs at least 3 characters.";
  if (f.description.trim().length < 20) return "Write a short description of at least 20 characters.";
  if (f.about.trim().length < 40) return "Write at least 40 characters in About.";
  if (f.benefits.filter((b) => b.trim()).length < 2) return "List at least 2 things members get.";
  return "";
}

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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Community name"><input className="input" maxLength={80} value={form.title} onChange={set("title")} /></Field>
          <Field label="Short name" hint="Used on cards and menus."><input className="input" maxLength={40} value={form.shortTitle} onChange={set("shortTitle")} /></Field>
          <Field label="Category"><Select value={form.category} onChange={set("category")} options={CATEGORIES} /></Field>
          <Field label="Main goal"><Select value={form.goal} onChange={set("goal")} options={GOALS} /></Field>
          <Field label="Short description" className="sm:col-span-2" hint={`${form.description.length}/180 · shown on the community card`}>
            <textarea rows={2} className="input" maxLength={180} value={form.description} onChange={set("description")} />
          </Field>
          <Field label="About the community" className="sm:col-span-2" hint={`${form.about.length}/800`}>
            <textarea rows={4} className="input" maxLength={800} value={form.about} onChange={set("about")} />
          </Field>
          <Field label="What members get" className="sm:col-span-2">
            <ListEditor items={form.benefits} onChange={set("benefits")} max={8} maxLength={60} placeholder="e.g. Weekly meal plans" />
          </Field>
          <Field label="Welcome message for new members" className="sm:col-span-2">
            <textarea rows={2} className="input" maxLength={300} value={form.welcomeMessage} onChange={set("welcomeMessage")} />
          </Field>
          <Field label="Note for the admin (optional)" className="sm:col-span-2" hint="Why you're making this change. Only the admin sees it.">
            <input className="input" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center gap-3 [&>button]:flex-1 sm:[&>button]:flex-none">
          <Button icon={Send} onClick={submit} disabled={busy}>{busy ? "Sending…" : open ? "Update request" : "Send for approval"}</Button>
          <Button tone="ghost" onClick={() => setForm(current)} disabled={!changed.length}>Undo my changes</Button>
          {changed.length > 0 && <span className="text-sm text-theme-ink-muted">{changed.length} field{changed.length > 1 ? "s" : ""} changed</span>}
        </div>
      </Card>

      <Card className="h-fit overflow-hidden xl:sticky xl:top-24">
        <div className="flex items-center gap-2 border-b border-theme-border px-4 py-3 text-sm font-extrabold"><Eye size={16} className="text-theme-primary" /> Preview of the website card</div>
        <div className="bg-gradient-to-br from-theme-primary-deep to-theme-primary p-5 text-white">
          <Badge tone="green">{form.category}</Badge>
          <h3 className="mt-2 break-words text-xl font-extrabold">{form.title || "Community name"}</h3>
          <p className="mt-1 break-words text-sm text-white/80">{form.description}</p>
          <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-white/80"><UsersRound size={14} /> {fmtNum(community.membersCount)} members</p>
        </div>
        <div className="space-y-2 p-4 text-sm">
          <p className="break-words text-theme-ink-muted">{form.about}</p>
          <div className="flex flex-wrap gap-1.5">
            {form.benefits.filter(Boolean).map((b) => <Badge key={b} tone="teal">{b}</Badge>)}
          </div>
        </div>
      </Card>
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
  const [tab, setTab] = useTab("details");
  return (
    <>
      <PageHeader title="Community" highlight="Details" sub="Your community's name, description, benefits and rules on the website." />
      <ApiErrorBanner />
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={[["details", "Details"], ["rules", "Rules"]]} />
      {tab === "details" ? <DetailsForm /> : <RulesForm />}
      {tab === "rules" && <p className="mt-3 flex items-center gap-1.5 text-xs text-theme-ink-muted"><ListChecks size={14} /> Tip: short, clear rules are easier to follow and to moderate.</p>}
    </>
  );
}
