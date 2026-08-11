import { MapAppClient } from "@/components/map/MapAppClient";

export default function Home() {
  return (
    <main className="relative h-full w-full flex-1 overflow-hidden">
      <MapAppClient />
    </main>
  );
}
