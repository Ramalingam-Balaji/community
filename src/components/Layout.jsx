import { useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell, CalendarDays, ChevronDown, ClipboardCheck, ExternalLink, LayoutDashboard, LogOut, Menu, MessagesSquare, Settings, ShieldCheck,
  Trophy, Users, UsersRound, X,
} from "lucide-react";
import logo from "../assets/logo.png";
import { useLeader } from "../store/LeaderStore";
import { WEBSITE_URL } from "../utils/website";
import { Avatar, Toasts, cx, useLockBodyScroll } from "./ui";

export const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/community", label: "My Communities", icon: UsersRound, always: true },
  { to: "/members", label: "Members", icon: Users },
  { to: "/posts", label: "Posts & Moderation", icon: MessagesSquare },
  { to: "/challenges", label: "Challenges", icon: Trophy },
  { to: "/events", label: "Events", icon: CalendarDays },
  { to: "/requests", label: "Approval Requests", icon: ClipboardCheck, always: true },
  { to: "/settings", label: "Settings", icon: Settings, always: true },
];

function Sidebar({ open, onClose, badges, communityId }) {
  const { leader, setCommunityId, communityInfo } = useLeader();
  const many = leader.communityIds.length > 1;
  useLockBodyScroll(open);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <>
      <div className={cx("fixed inset-0 z-30 bg-black/40 transition-opacity lg:hidden", open ? "opacity-100" : "pointer-events-none opacity-0")} onClick={onClose} aria-hidden="true" />
      <aside
        aria-label="Main menu"
        className={cx(
          "fixed inset-y-0 left-0 z-40 flex w-[260px] max-w-[85vw] flex-col bg-theme-primary-deep text-white shadow-2xl transition-transform duration-200 lg:translate-x-0 lg:shadow-none",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <div className="rounded-xl bg-white px-3 py-2">
            <img src={logo} alt="EatProtein" className="h-8 w-auto" />
          </div>
          <button type="button" className="-mr-2 flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10 lg:hidden" onClick={onClose} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>
        <div className="px-6 pb-1 pt-2 text-[20px] font-extrabold">Protein Ambassador</div>
        <div className="px-6 pb-3 text-xs font-semibold text-white/60">Protein Club</div>
        {many && (
          <label className="mx-4 mb-3 block md:hidden">
            <span className="mb-1 block text-xs font-semibold text-white/60">Community</span>
            <select
              value={communityId}
              onChange={(e) => { setCommunityId(e.target.value); onClose(); }}
              className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-base font-bold text-white outline-none focus:border-white/60"
            >
              {leader.communityIds.map((id) => (
                <option key={id} value={id} className="text-theme-ink">{communityInfo(id)?.title}</option>
              ))}
            </select>
          </label>
        )}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {NAV.filter((n) => communityId || n.always || n.end).map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) => cx("flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] font-bold transition lg:py-2.5", isActive ? "bg-theme-sparkle text-white shadow" : "text-white/85 hover:bg-white/10 hover:text-white")}
            >
              <Icon size={19} />
              <span className="flex-1">{label}</span>
              {badges[to] > 0 && <span className="rounded-full bg-theme-accent px-1.5 text-[11px] font-extrabold">{badges[to]}</span>}
            </NavLink>
          ))}
        </nav>
        <a href={`${WEBSITE_URL}/protein-club/${communityId ? `community/${communityId}` : "communities"}`} target="_blank" rel="noreferrer" className="mx-4 mb-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center gap-3 rounded-xl border border-white/25 px-4 py-3 text-sm font-semibold text-white/90 hover:bg-white/10">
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
  const { leader, communityId, setCommunityId, communityInfo } = useLeader();
  const [open, setOpen] = useState(false);
  const many = leader.communityIds.length > 1;
  return (
    <div className="relative hidden md:block">
      <button type="button" disabled={!many} onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-xl border border-theme-border px-4 py-2 text-sm disabled:cursor-default">
        <span className="text-theme-ink-muted">Community:</span>
        <span className="font-extrabold">{communityInfo(communityId)?.shortTitle || "Not assigned yet"}</span>
        {many && <ChevronDown size={16} />}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-theme-border bg-white py-1 shadow-2xl">
            {leader.communityIds.map((id) => (
              <button key={id} type="button" onClick={() => { setCommunityId(id); setOpen(false); }} className={cx("block w-full px-4 py-2 text-left text-sm font-semibold hover:bg-theme-surface-alt", id === communityId && "text-theme-primary")}>
                {communityInfo(id)?.title}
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
      <button type="button" aria-label="Notifications" aria-expanded={open} className="relative flex h-10 w-10 items-center justify-center rounded-xl text-theme-ink hover:bg-theme-surface-alt" onClick={() => setOpen((o) => !o)}>
        <Bell size={21} />
        {total > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-theme-accent ring-2 ring-white" />}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="fixed inset-x-3 top-[68px] z-40 rounded-2xl border border-theme-border bg-white p-2 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80">
            <div className="px-3 py-2 text-sm font-extrabold">Needs your attention</div>
            {items.map((i) => (
              <button key={i.label} type="button" className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left sm:py-2 text-sm hover:bg-theme-surface-alt" onClick={() => { setOpen(false); navigate(i.to); }}>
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
      <button type="button" aria-label="Account menu" aria-expanded={open} className="flex items-center gap-1.5 rounded-xl px-1 py-1 hover:bg-theme-surface-alt sm:gap-2.5 sm:px-2" onClick={() => setOpen((o) => !o)}>
        <Avatar name={leader.name} avatar={leader.avatar} size={36} />
        <span className="hidden text-left sm:block">
          <span className="block max-w-[160px] truncate text-[15px] font-extrabold leading-tight">{leader.name}</span>
          <span className="flex items-center gap-1 text-xs text-theme-ink-muted"><ShieldCheck size={12} className="text-theme-primary" />{leader.title}</span>
        </span>
        <ChevronDown size={16} className="hidden sm:block" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-52 rounded-xl border border-theme-border bg-white py-1 shadow-2xl">
            <div className="border-b border-theme-border px-3 py-2 sm:hidden">
              <b className="block truncate text-sm">{leader.name}</b>
              <span className="block truncate text-xs text-theme-ink-muted">{leader.title}</span>
            </div>
            <button type="button" className="flex w-full items-center gap-2 px-3 py-2.5 text-sm font-semibold hover:bg-theme-surface-alt" onClick={() => { setOpen(false); navigate("/settings"); }}>
              <Settings size={15} /> Settings
            </button>
            <button type="button" className="flex w-full items-center gap-2 px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50" onClick={logout}>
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

  // New page: start at the top and make sure the mobile menu is closed.
  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [pathname]);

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
        <header className="sticky top-0 z-20 flex items-center gap-1.5 border-b border-theme-border bg-white/95 px-2 py-3 backdrop-blur sm:gap-3 sm:px-6">
          <button type="button" className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg hover:bg-theme-surface-alt lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu size={22} />
            {Object.values(badges).some(Boolean) && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-theme-accent ring-2 ring-white" />}
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-extrabold sm:text-lg lg:text-[22px]">{community?.title || "Protein Ambassador"}</div>
            <div className="truncate text-xs font-semibold text-theme-ink-muted lg:hidden">{current?.label}</div>
          </div>
          <CommunitySwitcher />
          <NotificationsMenu items={notifItems} />
          <UserMenu />
        </header>
        <main className="mx-auto max-w-[1600px] px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:p-6">
          <Outlet />
        </main>
      </div>
      <Toasts />
    </div>
  );
}
