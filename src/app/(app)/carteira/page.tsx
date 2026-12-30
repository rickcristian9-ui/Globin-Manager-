"use client";
import { IdCard } from "@/components/IdCard";
import { State, useApi } from "@/components/ui";

export default function Carteira() {
  const { data, error } = useApi("members");
  return <State data={data} error={error}>{() => { const me = data.members.find((m: any) => m.id === data.me); return me ? <IdCard m={me} /> : <p>Carteira indisponível.</p>; }}</State>;
}
