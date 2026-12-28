import { ExternalLink, PlayCircle } from "lucide-react";
import { Badge } from "./ui";

// Day-by-day content of a challenge. Same fields as the admin panel's
// challenges: { dayNo, week, title, videoUrl, duration, activities, assignment }.

export const MAX_DAYS = 21;
export const MAX_ACTIVITIES = 5;

export const blankDay = (i, activities = []) => ({
  dayNo: i + 1, week: Math.floor(i / 7) + 1, title: "", videoUrl: "", duration: "", activities: [...activities], assignment: "",
});

/** Always 21 days, so making a challenge shorter and longer again loses nothing. */
export const fillDays = (days = [], activities = []) =>
  Array.from({ length: MAX_DAYS }, (_, i) => ({ ...blankDay(i, days.length ? [] : activities), ...(days[i] || {}), dayNo: i + 1, week: Math.floor(i / 7) + 1 }));

const YOUTUBE = /^https?:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)[\w-]{11}(?:[?&#/]|$)/i;

/** Only links the website can play: YouTube, or a direct video file. */
export function isPlayableVideo(url = "") {
  if (YOUTUBE.test(url)) return true;
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) && /\.(mp4|webm|m4v)$/i.test(u.pathname);
  } catch {
    return false;
  }
}

export const cleanDay = (d) => ({
  dayNo: d.dayNo,
  week: d.week,
  title: d.title.trim(),
  videoUrl: d.videoUrl.trim(),
  duration: d.duration.trim(),
  activities: [...new Set(d.activities.map((a) => a.trim()).filter(Boolean))],
  assignment: d.assignment.trim(),
});

/** What is still missing on a day, or "" when it is ready to send. */
export function dayProblem(day) {
  const d = cleanDay(day);
  if (d.title.length < 3) return "Add a title.";
  if (!d.videoUrl) return "Add a video link.";
  if (!isPlayableVideo(d.videoUrl)) return "Use a YouTube link or a direct video file link (.mp4 or .webm).";
  if (d.duration && !/^\d{1,3}:[0-5]\d$/.test(d.duration)) return "Write the duration as minutes:seconds, e.g. 4:32.";
  if (!d.activities.length) return "Add at least one activity.";
  return "";
}

/** Read-only list of days. Pass `before` to mark the days that changed. */
export function DaysReview({ days = [], before }) {
  if (!days.length) return null;
  const changed = (d, i) => before && JSON.stringify(before[i]) !== JSON.stringify(d);
  return (
    <div className="divide-y divide-theme-border overflow-hidden rounded-xl border border-theme-border">
      {days.map((d, i) => (
        <details key={d.dayNo} className="group">
          <summary className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-theme-surface-alt/60">
            <b className="w-14 shrink-0 text-theme-primary">Day {d.dayNo}</b>
            <span className="min-w-0 flex-1 break-words font-semibold">{d.title}</span>
            {changed(d, i) && <Badge tone="orange">Changed</Badge>}
            {d.duration && <span className="shrink-0 text-xs text-theme-ink-muted">{d.duration}</span>}
          </summary>
          <div className="space-y-2 bg-theme-surface-alt/40 px-3 py-3 text-sm">
            {/^https?:\/\//i.test(d.videoUrl) ? (
              <a href={d.videoUrl} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1.5 font-bold text-theme-primary underline">
                <PlayCircle size={15} className="shrink-0" /><span className="truncate">{d.videoUrl}</span><ExternalLink size={13} className="shrink-0" />
              </a>
            ) : <p className="text-theme-ink-muted">No video</p>}
            <ul className="list-disc space-y-0.5 pl-5">{(d.activities || []).map((a, j) => <li key={j} className="break-words">{a}</li>)}</ul>
            <p className="break-words"><b>Assignment:</b> {d.assignment || <span className="text-theme-ink-muted">None</span>}</p>
          </div>
        </details>
      ))}
    </div>
  );
}
