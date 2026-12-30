"use client";
import { useEffect } from "react";
import { subscribe } from "@/lib/realtime";
import { useApi } from "./ui";

/** Faixa de anúncio do Criador, atualizada em tempo real. */
export function Announcement() {
  const { data, reload } = useApi("announcement", 300_000);
  useEffect(() => subscribe("announce", () => reload()), [reload]);
  const text = data?.announcement?.text;
  return text ? <div role="alert" className="rounded-2xl bg-gradient-to-r from-gold to-gold2 p-3 text-sm font-bold text-ink">📢 {text}</div> : null;
}
