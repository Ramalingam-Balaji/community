import { useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell, CalendarDays, ChevronDown, ClipboardCheck, ExternalLink, LayoutDashboard, LogOut, Menu, MessagesSquare, Settings, ShieldCheck,
  Trophy, Users, UsersRound, X,
} from "lucide-react";
import logo from "../assets/logo.png";
import { useLeader } from "../store/LeaderStore";
import { BASE_COMMUNITIES } from "../data/seed";
import { Avatar, Toasts, cx } from "./ui";

export const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/community", label: "Community Details", icon: UsersRound },
  { to: "/members", label: "Members", icon: Users },
  { to: "/posts", label: "Posts & Moderation", icon: MessagesSquare },
  { to: "/challenges", label: "Challenges", icon: Trophy },
  { to: "/events", label: "Events", icon: CalendarDays },
  { to: "/requests", label: "Approval Requests", icon: ClipboardCheck },
  { to: "/settings", label: "Settings", icon: Settings },
];

const WEBSITE_URL = (import.meta.env.VITE_WEBSITE_URL || "http://localhost:3000").replace(/\/$/, "");

function Sidebar({ open, onClose, badges, communityId }) {
  return (
    <>
      <div className={cx("fixed inset-0 z-30 bg-black/40 lg:hidden", open ? "block" : "hidden")} onClick={onClose} />
      <aside className={cx("fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col bg-theme-primary-deep text-white transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <div className="rounded-xl bg-white px-3 py-2">
            <img src={logo} alt="EatProtein" className="h-8 w-auto" />
          </div>
          <button type="button" className="lg:hidden" onClick={onClose} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>
        <div className="px-6 pb-1 pt-2 text-[20px] font-extrabold">Community Leader</div>
        <div className="px-6 pb-3 text-xs font-semibold text-white/60">Protein Club</div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) => cx("flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-bold transition", isActive ? "bg-theme-sparkle text-white shadow" : "text-white/85 hover:bg-white/10 hover:text-white")}
            >
              <Icon size={19} />
              <span className="flex-1">{label}</span>
              {badges[to] > 0 && <span className="rounded-full bg-theme-accent px-1.5 text-[11px] font-extrabold">{badges[to]}</span>}
            </NavLink>
          ))}
        </nav>
        <a href={`${WEBSITE_URL}/protein-club/community/${communityId}`} target="_blank" rel="noreferrer" className="mx-4 mb-5 flex items-center gap-3 rounded-xl border border-white/25 px-4 py-3 text-sm font-semibold text-white/90 hover:bg-white/10">
          <ExternalLink size={22} />
          <span className="leading-snug">
            View on website
            <br />
            <span className="text-white/60">What members see</span>
          </span>
        </a>
      </aside>
    </>
  );
}

function CommunitySwitcher() {
  const { leader, communityId, setCommunityId } = useLeader();
  const [open, setOpen] = useState(false);
  const many = leader.communityIds.length > 1;
  return (
    <div className="relative hidden md:block">
      <button type="button" disabled={!many} onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-xl border border-theme-border px-4 py-2 text-sm disabled:cursor-default">
        <span className="text-theme-ink-muted">Community:</span>
        <span className="font-extrabold">{BASE_COMMUNITIES[communityId]?.shortTitle}</span>
        {many && <ChevronDown size={16} />}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-theme-border bg-white py-1 shadow-2xl">
            {leader.communityIds.map((id) => (
              <button key={id} type="button" onClick={() => { setCommunityId(id); setOpen(false); }} className={cx("block w-full px-4 py-2 text-left text-sm font-semibold hover:bg-theme-surface-alt", id === communityId && "text-theme-primary")}>
                {BASE_COMMUNITIES[id]?.title}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function NotificationsMenu({ items }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const total = items.reduce((s, i) => s + i.count, 0);
  return (
    <div className="relative">
      <button type="button" aria-label="Notifications" className="relative flex h-10 w-10 items-center justify-center rounded-xl text-theme-ink hover:bg-theme-surface-alt" onClick={() => setOpen((o) => !o)}>
        <Bell size={21} />
        {total > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-theme-accent ring-2 ring-white" />}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-80 rounded-2xl border border-theme-border bg-white p-2 shadow-2xl">
            <div className="px-3 py-2 text-sm font-extrabold">Needs your attention</div>
            {items.map((i) => (
              <button key={i.label} type="button" className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-theme-surface-alt" onClick={() => { setOpen(false); navigate(i.to); }}>
                <span className="font-semibold">{i.label}</span>
                <span className={cx("rounded-full px-2 text-xs font-extrabold", i.count ? "bg-theme-accent-soft text-theme-accent" : "bg-gray-100 text-gray-500")}>{i.count}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function UserMenu() {
  const { leader, logout } = useLeader();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  return (
    <div className="relative">
      <button type="button" className="flex items-center gap-2.5 rounded-xl px-2 py-1 hover:bg-theme-surface-alt" onClick={() => setOpen((o) => !o)}>
        <Avatar name={leader.name} avatar={leader.avatar} size={40} />
        <span className="hidden text-left sm:block">
          <span className="block text-[15px] font-extrabold leading-tight">{leader.name}</span>
          <span className="flex items-center gap-1 text-xs text-theme-ink-muted"><ShieldCheck size={12} className="text-theme-primary" />{leader.title}</span>
        </span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-48 rounded-xl border border-theme-border bg-white py-1 shadow-2xl">
            <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-sm font-semibold hover:bg-theme-surface-alt" onClick={() => { setOpen(false); navigate("/settings"); }}>
              <Settings size={15} /> Settings
            </button>
            <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50" onClick={logout}>
              <LogOut size={15} /> Log out
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Layout() {
  const { local, requests, communityId, community } = useLeader();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  const counts = useMemo(
    () => ({
      proofs: local.submissions.filter((s) => s.status === "pending").length,
      reports: local.reports.filter((r) => r.status === "open").length,
      changes: requests.filter((r) => r.status === "changes_requested").length,
      waiting: requests.filter((r) => r.status === "pending").length,
    }),
    [local, requests]
  );

  const badges = { "/posts": counts.reports, "/challenges": counts.proofs, "/requests": counts.changes };
  const notifItems = [
    { label: "Changes asked by the admin", count: counts.changes, to: "/requests?tab=changes_requested" },
    { label: "Reported posts", count: counts.reports, to: "/posts?tab=reported" },
    { label: "Challenge proofs to review", count: counts.proofs, to: "/challenges?tab=proofs" },
    { label: "Waiting for admin approval", count: counts.waiting, to: "/requests" },
  ];
  const current = NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)));

  return (
    <div className="min-h-full">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} badges={badges} communityId={communityId} />
      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-theme-border bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <button type="button" className="rounded-lg p-2 hover:bg-theme-surface-alt lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[22px] font-extrabold">{community?.title}</div>
            <div className="text-xs text-theme-ink-muted lg:hidden">{current?.label}</div>
          </div>
          <CommunitySwitcher />
          <NotificationsMenu items={notifItems} />
          <UserMenu />
        </header>
        <main className="mx-auto max-w-[1600px] p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
      <Toasts />
    </div>
  );
}
