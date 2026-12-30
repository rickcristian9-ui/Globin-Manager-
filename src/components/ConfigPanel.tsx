"use client";
import { api, Card, Form, State, useApi, type Field } from "@/components/ui";
import { DEFAULT_PERMISSIONS } from "@/lib/permissions";

export function ConfigPanel() {
  const { data, error, reload } = useApi("settings");
  return <State data={data} error={error}>{() => {
    const s = data.settings;
    const save = async (patch: object) => { await api("settings", patch, "PUT"); await reload(); };
    const num = (name: string, label: string): Field => ({ name, label, type: "number", initial: String(s[name]) });
    const numbers = [num("group_id", "ID do grupo principal"), num("training_max_steps", "Patentes por treinamento"), num("discount_percent", "Desconto da loja (%)"), num("vip_price", "Preço VIP (GC)"), num("vip_days", "Dias de VIP"), num("attendance_reward", "GC por presença"), num("referral_goal", "Indicados por UP"), num("referral_limit", "Máx. de UPs por indicação")];
    const json = (name: string, label: string): Field => ({ name, label, type: "textarea", initial: JSON.stringify(s[name], null, 1) });
    const ok = (v: boolean) => (v ? "✅ configurado" : "❌ ausente");
    return (<>
      <Card><p className="text-sm">Open Cloud: {ok(data.status.openCloud)}<br />Webhook Discord: {ok(data.status.webhook)}<br />OAuth: {ok(data.status.oauth)}</p><p className="mt-1 text-xs text-muted">Chaves de API ficam só nas variáveis de ambiente do servidor.</p></Card>
      <Card><h2 className="font-bold">Geral e loja</h2>
        <Form submit="Salvar" success="Salvo" fields={[...numbers,
          { name: "discount_until", label: "Desconto válido até (ISO, ex.: 2027-01-05T23:59:00-03:00)", initial: s.discount_until, required: false },
          { name: "discord_webhook", label: "Novo webhook (vazio mantém o atual)", required: false },
          { name: "discord_invite", label: "Convite do Discord", initial: s.discord_invite, required: false },
          { name: "official_channel", label: "Canal oficial (URL)", initial: s.official_channel, required: false }]}
          onSubmit={(v) => save({ ...v, ...Object.fromEntries(numbers.map((f) => [f.name, Number(v[f.name])])) })} />
      </Card>
      <Card><h2 className="font-bold">Hierarquia, cargos da loja e permissões</h2>
        <p className="text-xs text-muted">Divisões: {`[{"name":"BOPE","groupId":1,"roleId":"2","price":0}]`}. Permissões: {Object.entries(DEFAULT_PERMISSIONS).map(([k, v]) => `${k}=${v}`).join(", ")}.</p>
        <Form submit="Salvar" success="Salvo" fields={[json("hierarchy", "Hierarquia (usada sem comunidade)"), json("divisions", "Divisões"), json("permissions", "Rank mínimo por permissão")]}
          onSubmit={(v) => save(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, JSON.parse(x)])))} />
      </Card>
    </>);
  }}</State>;
}
