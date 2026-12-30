"use client";
import Link from "next/link";
import { Insignia } from "@/components/Insignia";
import { useMe } from "@/components/Shell";
import { Card, State, useApi } from "@/components/ui";
import { cleanRoleName, roleTag } from "@/lib/permissions";

export default function Patente() {
  const { user, next } = useMe();
  const { data, error } = useApi("data/hierarchy");
  return (<>
    <section className="hero text-center">
      <div className="flex justify-center"><Insignia tag={user.role_tag} size={112} /></div>
      <p className="mt-2 text-[11px] uppercase tracking-[0.25em] text-violet-300">Patente atual</p>
      <h2 className="text-2xl font-black">{user.role_name}</h2>
      <p className="text-sm text-violet-300">{next ? `Próxima: ${next.name}` : "Você está no topo."}</p>
    </section>
    <Link href="/solicitar" className="block rounded-xl bg-gold p-3 text-center text-sm font-bold text-ink">Solicitar patente</Link>
    <h2 className="section">Sua carreira</h2>
    <State data={data} error={error}>{() => {
      const up = [...data.roles].sort((a: any, b: any) => a.rank - b.rank);
      const i = up.findIndex((r: any) => r.rank >= user.rank_number);
      return <>{up.slice(Math.max(0, i - 2), Math.max(0, i - 2) + 6).reverse().map((r: any) => {
        const mine = r.rank === user.rank_number;
        return <Card key={r.id} className={`flex items-center gap-3 !p-3 ${mine ? "ring-2 ring-violet-500" : r.rank > user.rank_number ? "opacity-60" : ""}`}>
          <Insignia tag={roleTag(r.name)} size={36} /><b className="flex-1">{cleanRoleName(r.name)}</b>
          <span aria-hidden>{mine ? "📍" : r.rank < user.rank_number ? "✅" : "🔒"}</span>
        </Card>;
      })}</>;
    }}</State>
    <Card><p className="text-sm text-muted">Para subir: faça um treinamento (o instrutor envia a foto e o Criador aprova), solicite a patente ou use um código de UP.</p></Card>
  </>);
}
