"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useMe } from "./Shell";
import { Card, Empty } from "./ui";

/** Área restrita a um cargo especial (o servidor confere as permissões de cada dado). */
export function Area({ role, about, links, children }: { role: "CGEX" | "CDE"; about: string; links: [string, string][]; children?: ReactNode }) {
  const { user } = useMe();
  if (!user.special.includes(role)) return <Empty>Área exclusiva do cargo {role}. Só o painel do Criador coloca alguém aqui.</Empty>;
  return (<>
    <Card><h2 className="text-xl font-black text-gold">{role}</h2><p className="text-sm">{about}</p></Card>
    <div className="grid grid-cols-2 gap-2">{links.map(([label, href]) => <Link key={href} href={href} className="rounded-2xl border border-purple-500/30 bg-card p-4 text-center text-sm font-bold">{label}</Link>)}</div>
    {children}
  </>);
}
