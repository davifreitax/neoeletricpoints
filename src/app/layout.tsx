import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans/700.css";
import "./globals.css";
import { asset } from "@/lib/base";

export const metadata: Metadata = {
  title: "IEM — Indica Electric Map",
  description:
    "Mapa dos ativos da rede elétrica do Rio de Janeiro: localize chaves, religadores, transformadores e torres, filtre por tipo e gere rotas até o local.",
  applicationName: "Indica Electric Map",
  icons: {
    icon: [
      { url: asset("/favicon.ico"), sizes: "any" },
      { url: asset("/brand/iem-icon.svg"), type: "image/svg+xml" },
    ],
    apple: asset("/brand/apple-touch-icon.png"),
  },
  manifest: asset("/manifest.webmanifest"),
};

export const viewport: Viewport = {
  themeColor: "#0b3d91",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  );
}
