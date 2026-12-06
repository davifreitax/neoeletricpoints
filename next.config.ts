import type { NextConfig } from "next";

// Exportação estática: o build gera a pasta `out/`, pronta para subir no
// cPanel (HostGator) ou em qualquer servidor de arquivos estáticos.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
