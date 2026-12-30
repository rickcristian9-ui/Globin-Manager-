"use client";
import { useEffect, useState } from "react";

export const THEMES = [["dark", "🌙 Escuro"], ["light", "☀️ Claro"], ["system", "📱 Sistema"]] as const;
const EVENT = "gm-theme";
export function applyTheme(t: string) {
  try { localStorage.setItem("theme", t); } catch {}
  document.documentElement.classList.toggle("light", t === "light" || (t === "system" && matchMedia("(prefers-color-scheme: light)").matches));
  dispatchEvent(new CustomEvent(EVENT, { detail: t }));
}
export function useTheme() {
  const [theme, set] = useState("dark");
  useEffect(() => {
    let saved = "dark";
    try { saved = localStorage.getItem("theme") ?? "dark"; } catch {}
    const on = (e: Event) => set((e as CustomEvent<string>).detail);
    addEventListener(EVENT, on);
    applyTheme(saved);
    const mq = matchMedia("(prefers-color-scheme: light)");
    const system = () => { try { if (localStorage.getItem("theme") === "system") applyTheme("system"); } catch {} };
    mq.addEventListener("change", system);
    return () => { removeEventListener(EVENT, on); mq.removeEventListener("change", system); };
  }, []);
  return theme;
}
export function ThemeTabs() {
  const theme = useTheme();
  return (
    <div role="tablist" aria-label="Tema" className="grid grid-cols-3 gap-1 rounded-xl border border-purple-500/30 p-1">
      {THEMES.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={theme === id} onClick={() => applyTheme(id)} className={`rounded-lg py-1.5 text-xs ${theme === id ? "bg-gold font-bold text-ink" : "text-muted"}`}>{label}</button>)}
    </div>
  );
}
