"use client";
import { useEffect, useState } from "react";

/** Aviso de sem internet, número no ícone do app e comemoração de promoção. */
export function Extras({ userId, rank, roleName, unread }: { userId: string; rank: number; roleName: string; unread: number }) {
  const [online, setOnline] = useState(true);
  const [promoted, setPromoted] = useState(false);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update(); addEventListener("online", update); addEventListener("offline", update);
    return () => { removeEventListener("online", update); removeEventListener("offline", update); };
  }, []);
  useEffect(() => {
    const nav = navigator as any;
    (unread ? nav.setAppBadge?.(unread) : nav.clearAppBadge?.())?.catch(() => {});
  }, [unread]);
  useEffect(() => {
    try {
      const key = `rank:${userId}`, before = Number(localStorage.getItem(key) ?? rank);
      if (rank > before) { setPromoted(true); navigator.vibrate?.([100, 60, 200]); }
      localStorage.setItem(key, String(rank));
    } catch {}
  }, [userId, rank]);
  return (<>
    {!online && <p role="alert" className="rounded-xl bg-red-500 p-2 text-center text-xs font-bold text-white">Sem internet. Reconectando…</p>}
    {promoted && <button type="button" onClick={() => setPromoted(false)} className="w-full rounded-2xl bg-gradient-to-r from-gold to-gold2 p-4 text-center font-black text-ink">🎉 Parabéns! Você foi promovido a {roleName} 🎖️<span className="block text-xs font-normal">toque para fechar</span></button>}
  </>);
}
