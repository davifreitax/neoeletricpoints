import { MapAppClient } from "@/components/map/MapAppClient";

export default function Home() {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-4 py-2.5 shadow-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/novo-icone.ico"
          alt="NEP — NEO ELETRIC POINTS"
          className="h-11 w-11 shrink-0 rounded-xl border border-border bg-surface-2 object-contain p-1 shadow-md"
        />
        <div className="min-w-0">
          <h1 className="truncate text-base font-black uppercase tracking-wide text-foreground">
            NEP — Neo Eletric Points
          </h1>
          <p className="truncate text-[11px] text-muted">
            Visualizador e consulta de pontos e ativos elétricos do Rio de Janeiro
          </p>
        </div>
      </header>
      <main className="relative h-full w-full flex-1 overflow-hidden">
        <MapAppClient />
      </main>
    </div>
  );
}