import { MapAppClient } from "@/components/map/MapAppClient";

export default function Home() {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <main className="h-full w-full overflow-hidden">
        <MapAppClient />
      </main>
    </div>
  );
}