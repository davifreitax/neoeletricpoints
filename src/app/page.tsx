import { MapAppClient } from "@/components/map/MapAppClient";

export default function Home() {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <main className="h-full w-full overflow-hidden">
        <MapAppClient />
      </main>
      <a
        href="https://neo-eletric-points.vercel.app"
        className="pointer-events-auto absolute right-3 top-3 z-[1200] flex items-center gap-2 rounded-lg border border-border bg-surface/90 px-2 py-1 shadow-lg backdrop-blur transition-colors hover:border-accent"
        title="NEP — NEO ELETRIC POINTS"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/novo-icone.ico"
          alt=""
          className="h-6 w-6 shrink-0 rounded-md object-contain"
        />
        <span className="text-[11px] font-black uppercase tracking-wide text-foreground">
          NEP
        </span>
      </a>
    </div>
  );
}