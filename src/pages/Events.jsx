import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, CalendarPlus, Clock3, Link2, MapPin, Pencil, Users, XCircle } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { EVENT_TYPES } from "../data/seed";
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Modal, PageHeader, Select } from "../components/ui";
import { ApiErrorBanner, ApprovalNote, OpenRequestBanner, RequestStatusBadge } from "../components/RequestParts";
import { fmtDate } from "../utils/format";

const FIELDS = ["title", "type", "mode", "date", "startTime", "endTime", "location", "link", "hostName", "capacity", "description"];
const pick = (o) => Object.fromEntries(FIELDS.map((k) => [k, o[k]]));
const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const time12 = (t) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

function EventEditor({ open, onClose, eventItem, request }) {
  const { submitChange, editRequest, leader } = useLeader();
  const empty = { title: "", type: "Webinar", mode: "online", date: inDays(7), startTime: "19:00", endTime: "20:00", location: "", link: "", hostName: `${leader.name}, ${leader.title}`, capacity: 200, description: "" };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(request ? { ...empty, ...request.payload } : eventItem ? { ...empty, ...pick(eventItem) } : empty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, eventItem, request]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));

  const submit = async () => {
    setError("");
    const p = { ...form, title: form.title.trim(), description: form.description.trim(), location: form.location.trim(), link: form.link.trim(), hostName: form.hostName.trim(), capacity: Number(form.capacity) };
    if (p.title.length < 5) return setError("Give the event a title of at least 5 characters.");
    if (p.date < new Date().toISOString().slice(0, 10)) return setError("The date can't be in the past.");
    if (p.endTime <= p.startTime) return setError("The end time must be after the start time.");
    if (p.mode === "online" && !/^https:\/\//i.test(p.link)) return setError("Add the joining link (starting with https://).");
    if (p.mode === "offline" && p.location.length < 5) return setError("Add the venue address.");
    if (p.description.length < 20) return setError("Describe the event in at least 20 characters.");
    if (!(p.capacity > 0)) return setError("Seats must be more than 0.");
    setBusy(true);
    try {
      if (request) await editRequest(request.id, { payload: p, summary: `${request.action === "create" ? "New event" : "Edit event"}: ${p.title}` });
      else if (eventItem) await submitChange({ type: "event", action: "update", targetId: eventItem.id, summary: `Edit event: ${p.title}`, payload: p, before: pick(eventItem) });
      else await submitChange({ type: "event", action: "create", summary: `New event: ${p.title}`, payload: p });
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={request ? "Fix and send again" : eventItem ? "Edit event" : "New event"}
      footer={<><Button tone="outline" onClick={onClose}>Cancel</Button><Button icon={CalendarPlus} onClick={submit} disabled={busy}>{busy ? "Sending…" : "Send for approval"}</Button></>}>
      <div className="space-y-4">
        <ApprovalNote>Members can see and register for the event once the admin approves it.</ApprovalNote>
        {request?.adminNote && <p className="rounded-xl bg-violet-50 px-3 py-2 text-sm text-violet-900">Admin: “{request.adminNote}”</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
          <Field label="Event title"><input className="input" maxLength={100} value={form.title} onChange={set("title")} /></Field>
          <Field label="Type"><Select value={form.type} onChange={set("type")} options={EVENT_TYPES} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="Date"><input type="date" className="input" min={inDays(0)} value={form.date} onChange={set("date")} /></Field>
          <Field label="Starts"><input type="time" className="input" value={form.startTime} onChange={set("startTime")} /></Field>
          <Field label="Ends"><input type="time" className="input" value={form.endTime} onChange={set("endTime")} /></Field>
          <Field label="Seats"><input type="number" min="1" max="5000" className="input" value={form.capacity} onChange={set("capacity")} /></Field>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
          <Field label="Where"><Select value={form.mode} onChange={set("mode")} options={[["online", "Online"], ["offline", "In person"]]} /></Field>
          {form.mode === "online" ? (
            <Field label="Joining link" hint="Members see it after they register."><input className="input" type="url" inputMode="url" value={form.link} onChange={set("link")} placeholder="https://meet.google.com/…" /></Field>
          ) : (
            <Field label="Venue address"><input className="input" maxLength={160} value={form.location} onChange={set("location")} placeholder="e.g. RK Beach, near Kali Temple, Visakhapatnam" /></Field>
          )}
        </div>
        <Field label="Host"><input className="input" maxLength={80} value={form.hostName} onChange={set("hostName")} /></Field>
        <Field label="About the event" hint={`${form.description.length}/600`}><textarea rows={4} className="input" maxLength={600} value={form.description} onChange={set("description")} /></Field>
      </div>
    </Modal>
  );
}

function EventCard({ e, badge, children }) {
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center sm:h-14 sm:w-14 rounded-xl bg-theme-surface-alt text-center leading-tight text-theme-primary">
          <span><b className="block text-lg">{new Date(e.date).getDate()}</b><span className="text-[11px] font-bold uppercase">{new Date(e.date).toLocaleString("en-IN", { month: "short" })}</span></span>
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h3 className="break-words font-extrabold">{e.title}</h3>{badge}<Badge tone="teal" className="sm:hidden">{e.type}</Badge></div>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-theme-ink-muted">
            <span className="inline-flex items-center gap-1"><Clock3 size={13} />{time12(e.startTime)} – {time12(e.endTime)} IST</span>
            <span className="inline-flex min-w-0 items-center gap-1">{e.mode === "online" ? <Link2 size={13} className="shrink-0" /> : <MapPin size={13} className="shrink-0" />}<span className="min-w-0 break-words">{e.mode === "online" ? "Online" : e.location}</span></span>
            <span className="inline-flex items-center gap-1"><Users size={13} />{e.capacity} seats</span>
          </p>
        </div>
        <Badge tone="teal" className="hidden sm:inline-flex">{e.type}</Badge>
      </div>
      <p className="mt-2 break-words text-sm">{e.description}</p>
      <p className="mt-1 text-xs text-theme-ink-muted">Host: {e.hostName}</p>
      {children && <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">{children}</div>}
    </Card>
  );
}

export default function Events() {
  const { live, requests, openRequestFor, submitChange, withdrawRequest, toast } = useLeader();
  const [params, setParams] = useSearchParams();
  const [editor, setEditor] = useState(null);
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    if (params.get("new")) {
      setEditor({});
      const next = new URLSearchParams(params);
      next.delete("new");
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const waiting = requests.filter((r) => r.type === "event" && r.action === "create" && ["pending", "changes_requested"].includes(r.status));
  const upcoming = [...live.events].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <PageHeader title="Events" sub="Webinars, workshops and meetups for your members." actions={<Button icon={CalendarPlus} onClick={() => setEditor({})}>New event</Button>} />
      <ApiErrorBanner />
      {waiting.length > 0 && (
        <section className="mb-5">
          <h3 className="mb-2 text-sm font-extrabold text-theme-ink-muted">Waiting for approval</h3>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {waiting.map((r) => (
              <EventCard key={r.id} e={r.payload} badge={<RequestStatusBadge status={r.status} />}>
                {r.adminNote && <p className="w-full rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-900">Admin: “{r.adminNote}”</p>}
                <Button size="sm" tone="outline" icon={Pencil} onClick={() => setEditor({ request: r })}>{r.status === "changes_requested" ? "Fix and send again" : "Edit"}</Button>
                <Button size="sm" tone="ghost" onClick={() => withdrawRequest(r.id)}>Withdraw</Button>
              </EventCard>
            ))}
          </div>
        </section>
      )}
      <h3 className="mb-2 text-sm font-extrabold text-theme-ink-muted">Live on the website</h3>
      {upcoming.length ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {upcoming.map((e) => {
            const open = openRequestFor("event", e.id);
            return (
              <div key={e.id} className="space-y-2">
                <EventCard e={e} badge={<Badge tone="green">Live · {fmtDate(e.date)}</Badge>}>
                  {!open && <Button size="sm" tone="outline" icon={Pencil} onClick={() => setEditor({ eventItem: e })}>Edit</Button>}
                  {!open && <Button size="sm" tone="danger-outline" icon={XCircle} onClick={() => setCancelling(e)}>Cancel event</Button>}
                </EventCard>
                <OpenRequestBanner request={open} onEdit={(r) => setEditor({ request: r })} />
              </div>
            );
          })}
        </div>
      ) : (
        <Card><EmptyState icon={CalendarDays} text="No events live yet. Plan a webinar or a meetup for your members." /></Card>
      )}
      <EventEditor open={Boolean(editor)} onClose={() => setEditor(null)} eventItem={editor?.eventItem} request={editor?.request} />
      <ConfirmDialog open={Boolean(cancelling)} title={`Cancel “${cancelling?.title}”?`} message="After approval the event leaves the website and registered members are told it's cancelled." confirmLabel="Send to admin"
        onClose={() => setCancelling(null)}
        onConfirm={async () => {
          const e = cancelling;
          setCancelling(null);
          try {
            await submitChange({ type: "event", action: "delete", targetId: e.id, summary: `Cancel event: ${e.title}`, payload: {}, before: { title: e.title } });
          } catch (err) {
            toast(err.message, "error");
          }
        }} />
    </>
  );
}
