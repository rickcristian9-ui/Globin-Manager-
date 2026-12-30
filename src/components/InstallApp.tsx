"use client";
import { useEffect, useState } from "react";

/** Botão para colocar o site na tela inicial (Android instala direto; iPhone mostra o passo a passo). */
export function InstallApp() {
  const [prompt, setPrompt] = useState<any>();
  const [help, setHelp] = useState(false);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    setInstalled(matchMedia("(display-mode: standalone)").matches);
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    const on = (e: Event) => { e.preventDefault(); setPrompt(e); };
    const done = () => setInstalled(true);
    addEventListener("beforeinstallprompt", on); addEventListener("appinstalled", done);
    return () => { removeEventListener("beforeinstallprompt", on); removeEventListener("appinstalled", done); };
  }, []);
  if (installed) return null;
  return (
    <div className="text-center">
      <button type="button" className="w-full rounded-xl border border-violet-500 py-2 text-sm font-bold text-gold" onClick={async () => { if (!prompt) return setHelp(!help); await prompt.prompt(); setPrompt(undefined); }}>📲 Instalar o app</button>
      {help && <p className="mt-2 text-xs text-muted">No iPhone: abra no Safari → botão Compartilhar → Adicionar à Tela de Início. No Android: menu ⋮ do Chrome → Adicionar à tela inicial.</p>}
    </div>
  );
}
