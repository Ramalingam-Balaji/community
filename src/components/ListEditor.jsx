import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button, IconButton } from "./ui";

/** Edit an ordered list of short texts (rules, benefits, daily tasks). */
export default function ListEditor({ items, onChange, max = 12, maxLength = 200, placeholder = "Add an item", numbered = false }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim().slice(0, maxLength);
    if (!v || items.length >= max) return;
    onChange([...items, v]);
    setDraft("");
  };
  const move = (i, d) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <div>
      <ol className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2">
            {numbered && <span className="mt-2 w-6 shrink-0 text-right text-sm font-extrabold text-theme-primary">{i + 1}.</span>}
            <textarea
              rows={1}
              className="input min-h-[40px] min-w-0 flex-1 resize-y"
              value={item}
              maxLength={maxLength}
              onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
            />
            <IconButton icon={ArrowUp} label="Move up" disabled={i === 0} onClick={() => move(i, -1)} />
            <IconButton icon={ArrowDown} label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} />
            <IconButton icon={Trash2} label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))} />
          </li>
        ))}
      </ol>
      {items.length < max ? (
        <div className="mt-2 flex gap-2">
          <input
            className="input min-w-0 flex-1"
            value={draft}
            maxLength={maxLength}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
          />
          <Button tone="outline" icon={Plus} className="shrink-0" onClick={add} disabled={!draft.trim()}>Add</Button>
        </div>
      ) : (
        <p className="mt-2 text-xs text-theme-ink-muted">Up to {max} items.</p>
      )}
    </div>
  );
}
