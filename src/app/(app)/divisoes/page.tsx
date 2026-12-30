"use client";
import { api, Button, Card, State, useAction, useApi } from "@/components/ui";
import { DIVISIONS } from "@/lib/divisions";

export default function Divisoes() {
  const { data, error, reload } = useApi("divisions");
  const a = useAction();
  const send = (body: object) => a.run(async () => { await api("divisions", body); await reload(); });
  return <State data={data} error={error}>{() => (<>
    {a.feedback}
    {DIVISIONS.map((d) => {
      const members = data.members.filter((m: any) => m.division === d.id);
      const mine = members.find((m: any) => m.user.id === data.me);
      const chief = data.all || (mine?.level ?? 0) >= 5;
      return (
        <Card key={d.id}>
          <h2 className="text-lg font-black text-gold">{d.id}</h2><p className="text-sm font-bold">{d.name}</p><p className="text-xs text-muted">{d.about}</p>
          <details className="mt-2 text-sm"><summary>Hierarquia</summary>{[...d.roles].reverse().map((r) => <p key={r.level} className="text-xs">{r.level}. {r.title}</p>)}</details>
          <details className="mt-2 text-sm"><summary>Membros ({members.filter((m: any) => m.level > 0).length})</summary>
            {members.map((m: any) => (
              <div key={m.user.id} className="mt-2"><p>[{m.user.role_tag}] {m.user.username} — <span className="text-muted">{d.roles[m.level - 1]?.title ?? "aguardando aprovação"}</span></p>
                {chief && m.user.id !== data.me && (data.all || m.level < mine.level) && (
                  <select className="field" aria-label={`Função de ${m.user.username}`} value="" onChange={(e: any) => confirm("Confirmar mudança?") && send({ action: "set", division: d.id, userId: m.user.id, level: Number(e.target.value) })}>
                    <option value="">Definir função…</option>{d.roles.filter((r) => data.all || r.level < mine.level).map((r) => <option key={r.level} value={r.level}>{r.title}</option>)}<option value="0">Remover / recusar</option>
                  </select>
                )}
              </div>
            ))}
          </details>
          {mine ? <Button ghost className="mt-3" disabled={a.busy} onClick={() => confirm(`Sair de ${d.id}?`) && send({ action: "leave", division: d.id })}>Sair</Button>
            : <Button className="mt-3" disabled={a.busy} onClick={() => send({ action: "join", division: d.id })}>Pedir para entrar</Button>}
        </Card>
      );
    })}
  </>)}</State>;
}
