import { DIVISIONS } from "@/lib/divisions";
import { DISCORD_NAME } from "@/lib/discord";
import { Avatar } from "./ui";
import { Insignia } from "./Insignia";

export function IdCard({ m }: { m: any }) {
  return (
    <section className="rounded-2xl border-2 border-violet-500 bg-card p-4">
      <p className="text-center text-[10px] font-bold uppercase tracking-widest text-gold">{DISCORD_NAME}</p>
      <div className="mt-3 flex items-center gap-3"><Avatar src={m.avatar_url} size={64} />
        <div className="min-w-0 flex-1"><h2 className="truncate text-xl font-black">{m.username}</h2><p className="text-sm">[{m.role_tag}] {m.role_name}</p>
          {m.special.length > 0 && <p className="text-xs text-gold">{m.special.join(" · ")}</p>}</div><Insignia tag={m.role_tag} size={52} /></div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
        <p className="rounded-xl border border-purple-500/30 p-2"><b className="block text-lg">{m.presences}</b>presenças</p>
        <p className="rounded-xl border border-purple-500/30 p-2"><b className="block text-lg">{m.hours}h</b>de serviço</p>
      </div>
      {m.divisions.filter((d: any) => d.level > 0).map((d: any) => <p key={d.division} className="mt-2 text-sm"><b>{d.division}</b> — {DIVISIONS.find((x) => x.id === d.division)?.roles[d.level - 1]?.title}</p>)}
      {m.sanctions.length > 0 && <p className="mt-2 text-sm text-red-500">{m.sanctions.map((x: any) => `⚠️ ${x.type}`).join("  ")}</p>}
      {m.medals.length > 0 && <p className="mt-2 text-sm">{m.medals.map((x: any) => `🎖️ ${x.medal}`).join("  ")}</p>}
    </section>
  );
}
