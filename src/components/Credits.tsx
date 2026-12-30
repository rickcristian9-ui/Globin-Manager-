import { DISCORD_INVITE, DISCORD_NAME } from "@/lib/discord";

export function Credits() {
  return (
    <div className="space-y-1 rounded-2xl border border-purple-500/20 bg-card p-4 text-center text-xs">
      <p className="font-bold text-gold">{DISCORD_NAME}</p>
      <p>Criadores: <b>Globin</b>, <b>Thee</b> e <b>Rkzin</b></p>
      <p>Presidente: <b>Rkzin</b></p>
      <a className="inline-block pt-1 text-sky-400" href={DISCORD_INVITE} target="_blank" rel="noreferrer">Entrar no nosso Discord</a>
    </div>
  );
}
