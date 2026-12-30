"use client";
import { api, Card, Form, State, useApi, when } from "@/components/ui";
import { useMe } from "@/components/Shell";
import { can } from "@/lib/permissions";

function Manage() {
  const { data, error, reload } = useApi("codes");
  return (
    <State data={data} error={error}>{() => (<>
      <Card><h2 className="font-bold">Criar código</h2>
        <Form submit="Criar" success="Código criado" fields={[{ name: "code", label: "Código (6+ caracteres)" }, { name: "reward_type", label: "Tipo", type: "select", options: [["globincoin", "GLOBINCOIN"], ["up_rank", "Up Rank"], ["desconto", "Desconto %"]] }, { name: "reward_value", label: "Valor", type: "number", initial: "1" }, { name: "max_uses", label: "Limite de usos", type: "number", initial: "1" }, { name: "expires_at", label: "Expira em", type: "datetime-local", required: false }]}
          onSubmit={async (v) => { await api("codes", { ...v, reward_value: Number(v.reward_value), max_uses: Number(v.max_uses), expires_at: v.expires_at ? new Date(v.expires_at).toISOString() : null }); await reload(); }} />
      </Card>
      {data.codes.map((c: any) => <Card key={c.id}><code>{c.code}</code><p className="text-xs text-muted">{c.reward_type} {c.reward_value} · {c.current_uses}/{c.max_uses}{c.expires_at && ` · até ${when(c.expires_at)}`}</p></Card>)}
    </>)}</State>
  );
}
export default function Codigos() {
  const { user, perms } = useMe();
  return (<>
    <Card><h2 className="font-bold">Resgatar código</h2><Form submit="Resgatar" success="Código resgatado!" fields={[{ name: "code", label: "Código" }]} onSubmit={(v) => api("codes/redeem", v)} /></Card>
    {can(user.rank_number, "codes.manage", perms) && <Manage />}
  </>);
}
