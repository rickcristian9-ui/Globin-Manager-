"use client";
import { useMe } from "@/components/Shell";
import { Card, State, useApi } from "@/components/ui";
import { can, type Permission } from "@/lib/permissions";
import { INSTRUCTOR_MIN_RANK } from "@/lib/training";

const RIGHTS: [Permission, string][] = [["events.manage", "Criar eventos"], ["cdp.view", "Capacitação (CDP)"], ["chat.moderate", "Moderar o chat"], ["codes.manage", "Criar códigos"], ["orders.approve", "Aprovar pedidos"], ["logs.view", "Ver registros"], ["docs.edit", "Editar documentos"], ["settings.manage", "Configurar o sistema"]];
export default function Direitos() {
  const { perms, base } = useMe();
  const { data, error } = useApi("data/hierarchy");
  const map = base ?? perms;
  return <State data={data} error={error}>{() => data.roles.map((r: any) => (
    <Card key={r.id}><b>{r.name}</b>
      <p className="text-xs text-muted">{["Chat, agenda, códigos e loja", ...(r.rank >= INSTRUCTOR_MIN_RANK ? ["Dar treinamento a patentes abaixo"] : []), ...RIGHTS.filter(([p]) => can(r.rank, p, map)).map(([, l]) => l)].join(" · ")}</p></Card>
  ))}</State>;
}
