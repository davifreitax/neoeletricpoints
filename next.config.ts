import type { NextConfig } from "next";

// Exportação estática: o build gera a pasta `out/`, pronta para subir no
// cPanel (HostGator) ou em qualquer servidor de arquivos estáticos.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
