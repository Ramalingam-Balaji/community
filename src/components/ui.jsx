import { useEffect, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Info, Search, TrendingDown, TrendingUp, X } from "lucide-react";
import { useLeader } from "../store/LeaderStore";

const avatars = import.meta.glob("../assets/avatar-*.webp", { eager: true, import: "default" });
const avatarSrc = (key) => (key ? avatars[`../assets/${key}.webp`] : null);

export const cx = (...c) => c.filter(Boolean).join(" ");

export function Card({ children, className = "", ...rest }) {
  return (
    <div className={cx("rounded-2xl border border-theme-border bg-white shadow-card", className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({ icon: Icon, title, action, sub, className = "" }) {
  return (
    <div className={cx("flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-4", className)}>
      <div className="flex items-center gap-2.5">
        {Icon && <Icon size={20} className="text-theme-primary" />}
        <div>
          <h3 className="whitespace-nowrap text-[17px] font-extrabold text-theme-ink">{title}</h3>
          {sub && <p className="text-xs text-theme-ink-muted">{sub}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

const btnTones = {
  primary: "bg-theme-primary text-white hover:bg-theme-primary-hover",
  accent: "bg-theme-accent text-white hover:bg-theme-accent-hover",
  outline: "border border-theme-border bg-white text-theme-ink hover:border-theme-primary hover:text-theme-primary",
  ghost: "text-theme-ink-muted hover:bg-theme-surface-alt hover:text-theme-primary",
  danger: "bg-red-600 text-white hover:bg-red-700",
  "danger-outline": "border border-red-200 bg-white text-red-600 hover:bg-red-50",
  success: "bg-theme-sparkle text-white hover:brightness-95",
};

export function Button({ tone = "primary", size = "md", icon: Icon, children, className = "", ...rest }) {
  const sizes = { sm: "px-2.5 py-1.5 text-xs gap-1", md: "px-3.5 py-2 text-sm gap-1.5", lg: "px-5 py-2.5 text-[15px] gap-2" };
  return (
    <button
      type="button"
      className={cx("inline-flex items-center justify-center rounded-lg font-bold transition disabled:cursor-not-allowed disabled:opacity-50", sizes[size], btnTones[tone], className)}
      {...rest}
    >
      {Icon && <Icon size={size === "sm" ? 14 : 16} />}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, tone = "ghost", className = "", ...rest }) {
  return (
    <button type="button" title={label} aria-label={label} className={cx("inline-flex h-8 w-8 items-center justify-center rounded-lg transition", btnTones[tone], className)} {...rest}>
      <Icon size={16} />
    </button>
  );
}

const badgeTones = {
  green: "bg-theme-sparkle-soft text-[#3f7d14] border-theme-sparkle-border",
  teal: "bg-theme-surface-alt text-theme-primary border-theme-border-strong/40",
  orange: "bg-theme-accent-soft text-theme-accent-hover border-theme-accent-border",
  red: "bg-red-50 text-red-600 border-red-200",
  gray: "bg-gray-50 text-gray-600 border-gray-200",
  blue: "bg-sky-50 text-sky-700 border-sky-200",
  purple: "bg-violet-50 text-violet-700 border-violet-200",
};

const statusTone = {
  active: "green", live: "green", published: "green", approved: "green", issued: "green", delivered: "green", activated: "green", sent: "green", completed: "teal", kept: "teal",
  pending: "orange", draft: "gray", scheduled: "blue", paid: "blue", confirmed: "blue", payment_pending: "orange", out_for_delivery: "purple", refund_initiated: "orange", cod: "gray", packed: "blue", shipped: "purple", created: "gray", assigned: "blue", invited: "orange", open: "orange", unused: "gray",
  hidden: "gray", paused: "gray", ended: "gray", suspended: "orange", muted: "orange", blocked: "red", rejected: "red", removed: "red", cancelled: "red", refunded: "red", inactive: "gray",
};

export function Badge({ children, tone = "teal", dot = false, className = "" }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize", badgeTones[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export const StatusBadge = ({ status }) => (
  <Badge tone={statusTone[status] || "gray"} dot>
    {String(status).replace(/[-_]/g, " ")}
  </Badge>
);

export function StatCard({ icon: Icon, value, label, delta, tone = "green", onClick }) {
  const tones = {
    green: "bg-theme-sparkle-soft text-theme-primary",
    blue: "bg-sky-50 text-sky-600",
    orange: "bg-theme-accent-soft text-theme-accent",
    purple: "bg-violet-50 text-violet-600",
    teal: "bg-theme-surface-alt text-theme-primary",
    red: "bg-red-50 text-red-600",
  };
  const up = delta == null || delta >= 0;
  return (
    <button type="button" onClick={onClick} className={cx("flex min-w-0 items-center gap-3 rounded-2xl border border-theme-border bg-white p-4 text-left shadow-card transition", onClick && "hover:border-theme-primary/40")}>
      <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
        <Icon size={22} />
      </span>
      <span className="min-w-0">
        <span className="block text-[24px] font-extrabold leading-none text-theme-ink">{value}</span>
        <span className="mt-1 block text-[13px] font-semibold leading-tight text-theme-ink-muted">{label}</span>
        {delta != null && (
          <span className={cx("mt-1 inline-flex items-center gap-1 text-xs font-extrabold", up ? "text-[#3f9a17]" : "text-red-600")}>
            {up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
            {up ? "+" : ""}
            {delta}%
          </span>
        )}
      </span>
    </button>
  );
}

export function PageHeader({ title, highlight, sub, actions }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[28px] font-extrabold leading-tight text-theme-ink">
          {title} {highlight && <span className="text-theme-primary">{highlight}</span>}
        </h1>
        {sub && <p className="mt-0.5 text-[15px] text-theme-ink-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search…", className = "" }) {
  return (
    <label className={cx("relative block", className)}>
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-theme-ink-muted" />
      <input className="input pl-9" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

export function Select({ value, onChange, options, className = "", ...rest }) {
  return (
    <label className={cx("relative block", className)}>
      <select className="input appearance-none pr-8" value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o];
          return (
            <option key={v} value={v}>
              {l}
            </option>
          );
        })}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-theme-ink-muted" />
    </label>
  );
}

export function Field({ label, children, hint, className = "" }) {
  return (
    <div className={className}>
      <span className="label">{label}</span>
      {children}
      {hint && <p className="mt-1 text-xs text-theme-ink-muted">{hint}</p>}
    </div>
  );
}

export function Tabs({ tabs, value, onChange, className = "", size = "md" }) {
  return (
    <div className={cx("inline-flex flex-wrap gap-1 rounded-xl border border-theme-border bg-white p-1", className)}>
      {tabs.map((t) => {
        const [v, l, count] = Array.isArray(t) ? t : [t, t];
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            className={cx("inline-flex items-center gap-1.5 rounded-lg font-bold transition", size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-sm", active ? "bg-theme-primary text-white" : "text-theme-ink-muted hover:text-theme-primary")}
          >
            {l}
            {count != null && <span className={cx("rounded-full px-1.5 text-[11px]", active ? "bg-white/20" : "bg-theme-surface-alt")}>{count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Modal({ open, onClose, title, sub, children, footer, size = "md" }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/45 p-4 sm:items-center" onMouseDown={onClose}>
      <div className={cx("my-8 w-full rounded-2xl bg-white shadow-2xl", widths[size])} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="flex items-start justify-between gap-4 border-b border-theme-border px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-theme-ink">{title}</h2>
            {sub && <p className="text-sm text-theme-ink-muted">{sub}</p>}
          </div>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-theme-border px-6 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", tone = "danger", onConfirm, onClose, children }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button tone="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button tone={tone} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        <AlertTriangle className="mt-0.5 shrink-0 text-theme-accent" size={20} />
        <div className="text-sm text-theme-ink">
          {message}
          {children}
        </div>
      </div>
    </Modal>
  );
}

// columns: [{ key, label, render?, className?, sortable? }]
export function DataTable({ columns, rows, empty = "Nothing here yet.", onRowClick, pageSize = 10 }) {
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState(null);
  useEffect(() => setPage(0), [rows.length]);

  const sorted = sort
    ? [...rows].sort((a, b) => {
        const va = a[sort.key];
        const vb = b[sort.key];
        const r = typeof va === "number" && typeof vb === "number" ? va - vb : String(va ?? "").localeCompare(String(vb ?? ""));
        return sort.dir === "asc" ? r : -r;
      })
    : rows;
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const view = sorted.slice(page * pageSize, page * pageSize + pageSize);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead className="border-y border-theme-border bg-theme-surface-alt/60">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={cx("th", c.sortable && "cursor-pointer select-none hover:text-theme-primary", c.className)}
                  onClick={() => c.sortable && setSort((s) => ({ key: c.key, dir: s?.key === c.key && s.dir === "desc" ? "asc" : "desc" }))}
                >
                  {c.label}
                  {sort?.key === c.key && (sort.dir === "asc" ? " ↑" : " ↓")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.map((r) => (
              <tr key={r.id} className={cx("border-b border-theme-border/70 last:border-0", onRowClick && "cursor-pointer hover:bg-theme-surface-alt/40")} onClick={() => onRowClick?.(r)}>
                {columns.map((c) => (
                  <td key={c.key} className={cx("td", c.className)}>
                    {c.render ? c.render(r) : r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <EmptyState text={empty} />}
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between border-t border-theme-border px-4 py-2.5 text-sm text-theme-ink-muted">
          <span>
            {page * pageSize + 1}–{Math.min(sorted.length, (page + 1) * pageSize)} of {sorted.length}
          </span>
          <div className="flex gap-1">
            <Button tone="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button tone="outline" size="sm" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function EmptyState({ text, icon: Icon = Info }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-theme-ink-muted">
      <Icon size={26} className="text-theme-border-strong" />
      {text}
    </div>
  );
}

export function Avatar({ name = "?", avatar, size = 32 }) {
  const src = avatarSrc(avatar);
  if (src) return <img src={src} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const palette = ["bg-theme-sparkle-soft text-theme-primary", "bg-theme-accent-soft text-theme-accent", "bg-sky-50 text-sky-700", "bg-violet-50 text-violet-700"];
  const tone = palette[name.length % palette.length];
  return (
    <span className={cx("flex shrink-0 items-center justify-center rounded-full font-extrabold", tone)} style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials}
    </span>
  );
}

export function UserCell({ user, sub }) {
  if (!user) return <span className="text-theme-ink-muted">Deleted user</span>;
  return (
    <span className="flex items-center gap-2.5">
      <Avatar name={user.name} avatar={user.avatar} size={30} />
      <span className="min-w-0">
        <span className="block truncate font-bold text-theme-ink">{user.name}</span>
        {sub !== false && <span className="block truncate text-xs text-theme-ink-muted">{sub ?? user.phone}</span>}
      </span>
    </span>
  );
}

export function ProgressBar({ value, max = 100, tone = "bg-theme-sparkle", className = "" }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={cx("h-2 w-full overflow-hidden rounded-full bg-theme-surface-alt", className)}>
      <div className={cx("h-full rounded-full", tone)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-theme-ink">
      <span className={cx("relative h-5 w-9 rounded-full transition", checked ? "bg-theme-primary" : "bg-gray-300")} onClick={() => onChange(!checked)}>
        <span className={cx("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition", checked ? "left-[18px]" : "left-0.5")} />
      </span>
      {label}
    </label>
  );
}

export function Toasts() {
  const { toasts } = useLeader();
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={cx("pointer-events-auto flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-xl", t.tone === "error" ? "bg-red-600" : t.tone === "info" ? "bg-theme-ink" : "bg-theme-primary")}>
          {t.tone === "error" ? <AlertTriangle size={16} /> : <Check size={16} />}
          {t.message}
        </div>
      ))}
    </div>
  );
}

export function RowMenu({ items }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);
  return (
    <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button type="button" aria-label="More actions" className="flex h-8 w-8 items-center justify-center rounded-lg text-theme-ink-muted hover:bg-theme-surface-alt" onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}>
        <span className="text-lg leading-none">⋮</span>
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-1 w-48 overflow-hidden rounded-xl border border-theme-border bg-white py-1 shadow-xl">
          {items.filter(Boolean).map((it) => (
            <button
              key={it.label}
              type="button"
              className={cx("flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold hover:bg-theme-surface-alt", it.danger ? "text-red-600" : "text-theme-ink")}
              onClick={() => { setOpen(false); it.onClick(); }}
            >
              {it.icon && <it.icon size={15} />}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
