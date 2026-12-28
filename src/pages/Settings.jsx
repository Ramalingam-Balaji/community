import { useState } from "react";
import { BellRing, RotateCcw, ShieldCheck, UserRound } from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { Avatar, Badge, Button, Card, CardHeader, ConfirmDialog, PageHeader, Toggle } from "../components/ui";

export default function Settings() {
  const { leader, communityInfo, settings, setSettings, resetDemo, toast, demoMode } = useLeader();
  const [confirm, setConfirm] = useState(false);
  const toggles = [
    ["pushApprovals", "Tell me when the admin approves, rejects or asks for changes"],
    ["pushReports", "Tell me when a post in my community is reported"],
    ["emailDigest", "Daily email summary"],
    ["weeklySummary", "Weekly community report"],
  ];
  return (
    <>
      <PageHeader title="Settings" sub="Your ambassador profile and notifications." />
      <div className="grid max-w-5xl grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader icon={UserRound} title="Your ambassador profile" sub="To change these, contact the EatProtein team." />
          <div className="space-y-3 px-4 pb-5 sm:px-5">
            <div className="flex items-center gap-3">
              <Avatar name={leader.name} avatar={leader.avatar} size={56} />
              <div className="min-w-0">
                <b className="block break-words text-lg">{leader.name}</b>
                <span className="flex items-center gap-1 text-sm text-theme-ink-muted"><ShieldCheck size={14} className="text-theme-primary" />{leader.title}</span>
              </div>
            </div>
            <p className="text-sm">Mobile: <b>+91 {leader.phone}</b></p>
            <div className="flex flex-wrap gap-1.5">{leader.communityIds.length ? leader.communityIds.map((id) => <Badge key={id} tone="teal">{communityInfo(id)?.title}</Badge>) : <span className="text-sm text-theme-ink-muted">No community assigned yet</span>}</div>
          </div>
        </Card>
        <Card>
          <CardHeader icon={BellRing} title="Notifications" />
          <div className="space-y-4 px-4 pb-5 sm:space-y-3 sm:px-5">
            {toggles.map(([key, label]) => (
              <div key={key}><Toggle checked={Boolean(settings[key])} onChange={(v) => { setSettings({ [key]: v }); toast("Saved"); }} label={label} /></div>
            ))}
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader icon={ShieldCheck} title="What needs admin approval" />
          <div className="grid grid-cols-1 gap-4 px-4 pb-5 text-sm sm:grid-cols-2 sm:px-5">
            <div>
              <b className="text-theme-primary">Sent to the admin first</b>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-theme-ink-muted">
                <li>Community name, description, benefits and welcome message</li>
                <li>Community rules</li>
                <li>Your posts, edits, pins and removals</li>
                <li>New, edited or ended challenges</li>
                <li>New, edited or cancelled events</li>
                <li>Removing a member, or changing a moderator</li>
              </ul>
            </div>
            <div>
              <b className="text-theme-primary">Works right away</b>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-theme-ink-muted">
                <li>Hiding a reported post (the admin can restore it)</li>
                <li>Muting a member for 7 days</li>
                <li>Approving or rejecting challenge proofs</li>
              </ul>
            </div>
          </div>
        </Card>
        <Card className="border-red-200 p-4 sm:p-5 lg:col-span-2">
          <h3 className="font-extrabold">Demo data</h3>
          <p className="mt-1 text-sm text-theme-ink-muted">
            {demoMode
              ? "Resets everything in this browser: members, proofs, reports, your requests and what is live, back to the sample data."
              : "Resets members, proofs and reports in this browser. Requests already sent to the admin are not affected."}
          </p>
          <Button className="mt-3 w-full sm:w-auto" tone="danger-outline" icon={RotateCcw} onClick={() => setConfirm(true)}>Reset demo data</Button>
        </Card>
      </div>
      <ConfirmDialog open={confirm} title="Reset demo data?" message={demoMode ? "Everything goes back to the sample data, including your requests." : "Members, proofs and reports go back to the sample data."} confirmLabel="Reset" onClose={() => setConfirm(false)} onConfirm={async () => { setConfirm(false); await resetDemo(); toast("Demo data reset"); }} />
    </>
  );
}
