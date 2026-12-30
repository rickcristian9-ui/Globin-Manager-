"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="space-y-3 p-6 text-center"><p>Algo deu errado nesta tela.</p><button className="rounded-xl bg-gold px-4 py-2 text-sm font-bold text-ink" onClick={reset}>Tentar de novo</button></div>;
}
