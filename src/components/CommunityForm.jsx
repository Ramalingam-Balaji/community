import { Eye, UsersRound } from "lucide-react";
import { CATEGORIES, GOALS } from "../data/seed";
import { Badge, Card, Field, Select } from "./ui";
import ListEditor from "./ListEditor";
import { fmtNum } from "../utils/format";

// The community form: used to change a live community and to add a new one.

export const PROFILE_FIELDS = ["title", "shortTitle", "category", "goal", "description", "about", "benefits", "welcomeMessage"];

export function validateProfile(f) {
  if (f.title.trim().length < 4) return "The community name needs at least 4 characters.";
  if (f.shortTitle.trim().length < 3) return "The short name needs at least 3 characters.";
  if (f.description.trim().length < 20) return "Write a short description of at least 20 characters.";
  if (f.about.trim().length < 40) return "Write at least 40 characters in About.";
  if (f.benefits.filter((b) => b.trim()).length < 2) return "List at least 2 things members get.";
  return "";
}

/** `set(key)` returns the change handler of that field. */
export function ProfileFields({ form, set, note, setNote, noteHint = "Why you're making this change. Only the admin sees it." }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Community name"><input className="input" aria-label="Community name" maxLength={80} value={form.title} onChange={set("title")} /></Field>
      <Field label="Short name" hint="Used on cards and menus."><input className="input" aria-label="Short name" maxLength={40} value={form.shortTitle} onChange={set("shortTitle")} /></Field>
      <Field label="Category"><Select aria-label="Category" value={form.category} onChange={set("category")} options={CATEGORIES} /></Field>
      <Field label="Main goal"><Select aria-label="Main goal" value={form.goal} onChange={set("goal")} options={GOALS} /></Field>
      <Field label="Short description" className="sm:col-span-2" hint={`${form.description.length}/180 · shown on the community card`}>
        <textarea rows={2} className="input" aria-label="Short description" maxLength={180} value={form.description} onChange={set("description")} />
      </Field>
      <Field label="About the community" className="sm:col-span-2" hint={`${form.about.length}/800`}>
        <textarea rows={4} className="input" aria-label="About the community" maxLength={800} value={form.about} onChange={set("about")} />
      </Field>
      <Field label="What members get" className="sm:col-span-2">
        <ListEditor items={form.benefits} onChange={set("benefits")} max={8} maxLength={60} placeholder="e.g. Weekly meal plans" />
      </Field>
      <Field label="Welcome message for new members" className="sm:col-span-2">
        <textarea rows={2} className="input" aria-label="Welcome message" maxLength={300} value={form.welcomeMessage} onChange={set("welcomeMessage")} />
      </Field>
      <Field label="Note for the admin (optional)" className="sm:col-span-2" hint={noteHint}>
        <input className="input" aria-label="Note for the admin" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </div>
  );
}

export function CardPreview({ form, membersCount }) {
  return (
    <Card className="h-fit overflow-hidden xl:sticky xl:top-24">
      <div className="flex items-center gap-2 border-b border-theme-border px-4 py-3 text-sm font-extrabold"><Eye size={16} className="text-theme-primary" /> Preview of the website card</div>
      <div className="bg-gradient-to-br from-theme-primary-deep to-theme-primary p-5 text-white">
        <Badge tone="green">{form.category}</Badge>
        <h3 className="mt-2 break-words text-xl font-extrabold">{form.title || "Community name"}</h3>
        <p className="mt-1 break-words text-sm text-white/80">{form.description || "Your short description"}</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-white/80"><UsersRound size={14} /> {fmtNum(membersCount)} {membersCount === 1 ? "member" : "members"}</p>
      </div>
      <div className="space-y-2 p-4 text-sm">
        <p className="break-words text-theme-ink-muted">{form.about}</p>
        <div className="flex flex-wrap gap-1.5">
          {form.benefits.filter(Boolean).map((b) => <Badge key={b} tone="teal">{b}</Badge>)}
        </div>
      </div>
    </Card>
  );
}
