import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Activity, CalendarPlus, CheckCircle2, ClipboardCheck, Flag, Globe2, ListChecks, MessageSquarePlus, Target, Trophy, UserCheck, Users,
} from "lucide-react";
import { useLeader } from "../store/LeaderStore";
import { Card, CardHeader, EmptyState, PageHeader, StatCard, cx } from "../components/ui";
import { ApiErrorBanner, RequestStatusBadge, TYPE_LABEL } from "../components/RequestParts";
import { fmtNum, timeAgo } from "../utils/format";

const WEEK = 7 * 24 * 60 * 60 * 1000;

export default function Dashboard() {
  const { leader, community, local, live, requests } = useLeader();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    const members = local.members.filter((m) => !live.removedMembers.includes(m.id));
    const activeWeek = members.filter((m) => Date.now() - new Date(m.lastActiveAt).getTime() < WEEK).length;
    const avgGoal = Math.round(members.reduce((s, m) => s + m.proteinGoalHit, 0) / Math.max(1, members.length));
    return {
      members: community.membersCount,
      activePct: Math.round((activeWeek / Math.max(1, members.length)) * 100),
      avgGoal,
      waiting: requests.filter((r) => r.status === "pending").length,
      proofs: local.submissions.filter((s) => s.status === "pending").length,
      reports: local.reports.filter((r) => r.status === "open").length,
      changes: requests.filter((r) => r.status === "changes_requested").length,
    };
  }, [local, live, requests, community]);

  const todo = [
    { label: "Changes the admin asked for", count: stats.changes, icon: ClipboardCheck, to: "/requests?tab=changes_requested", tone: "bg-violet-50 text-violet-700 border-violet-100" },
    { label: "Reported posts", count: stats.reports, icon: Flag, to: "/posts?tab=reported", tone: "bg-red-50 text-red-600 border-red-100" },
    { label: "Challenge proofs", count: stats.proofs, icon: CheckCircle2, to: "/challenges?tab=proofs", tone: "bg-theme-accent-soft text-theme-accent border-theme-accent-border" },
  ];

  const quick = [
    { label: "New post", icon: MessageSquarePlus, to: "/posts?new=1" },
    { label: "New challenge", icon: Trophy, to: "/challenges?new=1" },
    { label: "New event", icon: CalendarPlus, to: "/events?new=1" },
    { label: "Edit rules", icon: ListChecks, to: "/community?tab=rules" },
  ];

  return (
    <>
      <PageHeader title="Welcome back," highlight={`${leader.name.split(" ")[0]}!`} sub={`Here's how ${community.shortTitle} is doing today.`} />
      <ApiErrorBanner />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-5 md:grid-cols-3 xl:grid-cols-5 [&>*:last-child:nth-child(odd)]:col-span-2 md:[&>*:last-child:nth-child(odd)]:col-span-1">
        <StatCard icon={Users} value={fmtNum(stats.members)} label="Members" delta={community.membersCount > 1 ? 6 : undefined} tone="green" onClick={() => navigate("/members")} />
        <StatCard icon={Activity} value={`${stats.activePct}%`} label="Active this week" tone="blue" />
        <StatCard icon={Target} value={`${stats.avgGoal}%`} label="Avg. days protein goal hit" tone="orange" />
        <StatCard icon={Globe2} value={live.posts.length + live.challenges.length + live.events.length} label="Your items live on website" tone="teal" />
        <StatCard icon={ClipboardCheck} value={stats.waiting} label="Waiting for admin approval" tone="purple" onClick={() => navigate("/requests")} />
      </div>

      {/* On phones and tablets, put the to-do list first: it is what needs action. */}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="order-2 min-w-0 space-y-4 xl:order-1">
          <Card>
            <CardHeader icon={Users} title="Member growth" sub="Members and posts, last 6 months" />
            <div className="h-[220px] px-1 pb-3 sm:h-[260px] sm:px-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={local.growth} margin={{ left: 0, right: 12, top: 8 }}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#006B63" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#006B63" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#e2e8e6" vertical={false} />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} width={42} tickFormatter={fmtNum} />
                  <Tooltip formatter={(v, n) => [fmtNum(v), n === "members" ? "Members" : "Posts"]} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8e6" }} />
                  <Area type="monotone" dataKey="members" stroke="#006B63" strokeWidth={2.5} fill="url(#g1)" isAnimationActive={false} />
                  <Area type="monotone" dataKey="posts" stroke="#FF6A00" strokeWidth={2} fill="transparent" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader icon={ClipboardCheck} title="Your latest requests" sub="Public changes need admin approval" action={<button type="button" className="text-sm font-bold text-theme-primary" onClick={() => navigate("/requests")}>View all</button>} />
            {requests.length ? (
              <ul className="divide-y divide-theme-border px-4 pb-3 sm:px-5">
                {requests.slice(0, 5).map((r) => (
                  <li key={r.id} role="button" tabIndex={0} onClick={() => navigate(`/requests?open=${r.id}`)} onKeyDown={(e) => e.key === "Enter" && navigate(`/requests?open=${r.id}`)} className="-mx-2 flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg px-2 py-2.5 hover:bg-theme-surface-alt/50">
                    <span className="min-w-[12rem] flex-1">
                      <b className="block truncate text-sm">{r.summary}</b>
                      <span className="text-xs text-theme-ink-muted">{TYPE_LABEL[r.type]} · {timeAgo(r.updatedAt)}</span>
                    </span>
                    <RequestStatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState text="No requests yet. Post, start a challenge or update your rules to send one." />
            )}
          </Card>
        </div>

        <div className="order-1 grid gap-4 md:grid-cols-2 xl:order-2 xl:block xl:space-y-4">
          <Card className="p-4">
            <h3 className="mb-3 font-extrabold">To do</h3>
            <div className="space-y-2">
              {todo.map(({ label, count, icon: Icon, to, tone }) => (
                <button key={label} type="button" onClick={() => navigate(to)} className={cx("flex w-full items-center gap-3 rounded-xl border p-3 text-left transition hover:shadow-card", tone)}>
                  <Icon size={20} className="shrink-0" />
                  <span className="min-w-0 flex-1 text-sm font-bold">{label}</span>
                  <span className="text-xl font-extrabold">{count}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="mb-3 font-extrabold">Quick actions</h3>
            <div className="grid grid-cols-2 gap-2">
              {quick.map(({ label, icon: Icon, to }) => (
                <button key={label} type="button" onClick={() => navigate(to)} className="flex flex-col items-center gap-1.5 rounded-xl border border-theme-border p-3 text-center text-sm font-bold active:scale-[0.98] text-theme-ink transition hover:border-theme-primary hover:text-theme-primary">
                  <Icon size={20} className="text-theme-primary" />
                  {label}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4 md:col-span-2 xl:col-span-1">
            <h3 className="mb-2 flex items-center gap-2 font-extrabold"><UserCheck size={18} className="text-theme-primary" /> Recent activity</h3>
            <ul className="divide-y divide-theme-border">
              {!local.activity.length && <li className="py-2 text-sm text-theme-ink-muted">Nothing yet. What members do shows here.</li>}
              {local.activity.slice(0, 6).map((a) => (
                <li key={a.id} className="py-2 text-sm">
                  {a.text}
                  <span className="block text-xs text-theme-ink-muted">{timeAgo(a.at)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
