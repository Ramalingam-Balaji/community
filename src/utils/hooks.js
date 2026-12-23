import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

// Keeps the active tab in the URL (?tab=...) so links from the dashboard
// and notifications open the right tab.
export function useTab(defaultTab) {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || defaultTab;
  const setTab = useCallback(
    (t) => {
      const next = new URLSearchParams(params);
      if (t === defaultTab) next.delete("tab");
      else next.set("tab", t);
      setParams(next, { replace: true });
    },
    [params, setParams, defaultTab]
  );
  return [tab, setTab];
}

// Small form-state helper: const [form, set, setForm] = useForm(initial)
import { useState } from "react";
export function useForm(initial) {
  const [form, setForm] = useState(initial);
  const set = useCallback((key) => (e) => {
    const v = e && e.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e;
    setForm((f) => ({ ...f, [key]: v }));
  }, []);
  return [form, set, setForm];
}
