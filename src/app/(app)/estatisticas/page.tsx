"use client";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, State, useApi } from "@/components/ui";

const series = [["promocoes", "Promoções por semana", "#8b5cf6"], ["recrutas", "Novos no painel", "#22C55E"], ["mensagens", "Atividade do chat", "#38BDF8"], ["treinos", "Treinos aplicados", "#A78BFA"]] as const;
export default function Estatisticas() {
  const { data, error } = useApi("data/stats");
  return <State data={data} error={error}>{() => series.map(([key, label, fill]) => (
    <Card key={key}><h2 className="mb-2 text-sm font-bold">{label}</h2>
      <ResponsiveContainer width="100%" height={160}><BarChart data={data.weeks}><XAxis dataKey="semana" fontSize={10} stroke="#8b7bb8" /><YAxis allowDecimals={false} width={28} fontSize={10} stroke="#8b7bb8" /><Tooltip contentStyle={{ background: "#1D0F3B", border: 0, color: "#fff" }} /><Bar dataKey={key} name={label} fill={fill} radius={4} /></BarChart></ResponsiveContainer>
    </Card>
  ))}</State>;
}
