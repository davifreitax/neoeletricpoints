import { assetBadgeSvg, svgDataUrl } from '@/lib/assets';

const cache = new Map<string, string>();

export function AssetIcon({ tipo, size = 18, className = '' }: { tipo: string; size?: number; className?: string }) {
  let url = cache.get(tipo);
  if (!url) {
    url = svgDataUrl(assetBadgeSvg(tipo));
    cache.set(tipo, url);
  }
  return (
    <span
      aria-hidden
      className={`iem-badge ${className}`}
      style={{ width: size, height: size, backgroundImage: `url("${url}")` }}
    />
  );
}
