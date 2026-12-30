"use client";
import { useState } from "react";
import { compressPhoto } from "@/components/Photo";
import { api, Button, Card, Empty, State, useAction, useApi, when } from "@/components/ui";

function NewTraining({ data, done }: { data: any; done: () => unknown }) {
  const [who, setWho] = useState("");
  const [rank, setRank] = useState("");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState("");
  const a = useAction();
  const t = data.trainees.find((x: any) => x.id === who);
  const options = t ? data.roles.filter((r: any) => r.rank > t.rank_number && r.rank < data.myRank).slice(0, data.maxSteps) : [];
  return (
    <Card className="space-y-2"><h2 className="font-bold">Registrar treinamento</h2>
      <select className="field" aria-label="Militar" value={who} onChange={(e: any) => { setWho(e.target.value); setRank(""); }}><option value="">Militar treinado…</option>{data.trainees.map((x: any) => <option key={x.id} value={x.id}>{x.username} — {x.role_name}</option>)}</select>
      <select className="field" aria-label="Nova patente" value={rank} onChange={(e: any) => setRank(e.target.value)}><option value="">Nova patente…</option>{options.map((r: any) => <option key={r.rank} value={r.rank}>{r.name}</option>)}</select>
      <textarea className="field" rows={3} placeholder="Como foi o treino" value={notes} onChange={(e: any) => setNotes(e.target.value)} />
      <label className="block text-xs text-muted">Foto do treinamento (obrigatória)
        <input className="field" type="file" accept="image/*" onChange={(e: any) => { const f = e.target.files?.[0]; setPhoto(""); if (f) a.run(async () => setPhoto(await compressPhoto(f)), ""); }} /></label>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo && <img src={photo} alt="Prévia da foto" className="max-h-48 rounded-xl" />}
      <Button className="w-full" disabled={a.busy || !who || !rank || notes.trim().length < 5 || !photo} onClick={() => confirm(`Enviar o treinamento de ${t.username} para aprovação?`) && a.run(async () => {
        await api("training", { traineeId: who, rank: Number(rank), notes, photo }); setWho(""); setRank(""); setNotes(""); setPhoto(""); await done();
      }, "Enviado! A patente sai quando o Criador aprovar.")}>Enviar para aprovação</Button>
      {a.feedback}
    </Card>
  );
}

export default function Treinamento() {
  const { data, error, reload } = useApi("training");
  return <State data={data} error={error}>{() => (<>
    {data.instructor ? <NewTraining data={data} done={reload} /> : <Card><p className="text-sm">Só quem está acima de <b>Aspirante a Oficial</b> pode dar treinamento. Veja a Agenda para participar.</p></Card>}
    <h2 className="font-bold">Histórico</h2>
    {!data.reports.length && <Empty>Nenhum treinamento registrado.</Empty>}
    {data.reports.map((r: any) => <Card key={r.id}><p><b>{r.trainee.username}</b> <span className="text-xs text-muted">por {r.instructor?.username ?? "—"} · {when(r.created_at)}</span> <span className="text-gold">{r.status}</span></p><p className="text-sm">{r.notes}</p>
      {r.photo && <a href={r.photo} target="_blank" rel="noreferrer" className="text-sm text-sky-400">Ver foto</a>}</Card>)}
  </>)}</State>;
}
