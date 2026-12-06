'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Meta, PointInfo } from '@/lib/types';
import {
  AVG_TILE_KB,
  downloadPack,
  fmtBytes,
  readPacks,
  removePack,
  storageEstimate,
  tilesForPoints,
  type OfflinePack,
  type PackProgress,
} from '@/lib/offline';
import { OFFLINE_STYLE_URLS } from '@/lib/basemaps';
import { asset } from '@/lib/base';
import { IconCheck, IconClose } from '@/components/ui/Icons';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

function isIos() {
  return typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
}
function isStandalone() {
  return (
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true)
  );
}

export function useOfflineSummary() {
  const [packs, setPacks] = useState<Record<string, OfflinePack>>({});
  useEffect(() => {
    const load = () => setPacks(readPacks());
    load();
    window.addEventListener('iem:packs', load);
    return () => window.removeEventListener('iem:packs', load);
  }, []);
  return packs;
}

export function OfflinePanel({
  meta,
  points,
  online,
  onToast,
}: {
  meta: Meta;
  points: PointInfo[];
  online: boolean;
  onToast: (msg: string) => void;
}) {
  const packs = useOfflineSummary();
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<PackProgress | null>(null);
  const [usage, setUsage] = useState<{ usage: number; quota: number } | null>(null);
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(isStandalone);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    storageEstimate().then(setUsage);
    const h = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BeforeInstallPromptEvent);
    };
    const done = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', h);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('beforeinstallprompt', h);
      window.removeEventListener('appinstalled', done);
    };
  }, [packs]);

  const byBase = useMemo(() => {
    const m: Record<string, PointInfo[]> = {};
    for (const p of points) (m[p.base] ??= []).push(p);
    return m;
  }, [points]);

  const estimates = useMemo(() => {
    const e: Record<string, number> = {};
    for (const b of meta.bases) e[b.slug] = tilesForPoints(byBase[b.uot] ?? []).length;
    return e;
  }, [meta.bases, byBase]);

  const download = useCallback(
    async (slug: string) => {
      const base = meta.bases.find((b) => b.slug === slug);
      if (!base) return;
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setBusy(slug);
      setProgress({ done: 0, total: 1, bytes: 0, phase: 'Preparando' });
      try {
        const info = await downloadPack({
          slug,
          name: base.name,
          points: byBase[base.uot] ?? [],
          styleUrls: OFFLINE_STYLE_URLS,
          dataUrls: [asset('/data/meta.json'), asset('/data/points.all.json'), asset(`/data/lines.${slug}.json`)],
          onProgress: setProgress,
          signal: ctrl.signal,
        });
        window.dispatchEvent(new Event('iem:packs'));
        onToast(`${base.name} salva para uso sem internet (${fmtBytes(info.bytes)}).`);
      } catch (e) {
        if ((e as Error).name === 'AbortError') onToast('Download cancelado. O que já foi baixado continua salvo.');
        else onToast((e as Error).message || 'Não foi possível concluir o download.');
      } finally {
        setBusy(null);
        setProgress(null);
        abortRef.current = null;
      }
    },
    [meta.bases, byBase, onToast]
  );

  const remove = useCallback(
    async (slug: string) => {
      const base = meta.bases.find((b) => b.slug === slug);
      if (!base) return;
      const others = meta.bases
        .filter((b) => b.slug !== slug && packs[b.slug])
        .flatMap((b) => byBase[b.uot] ?? []);
      await removePack(slug, byBase[base.uot] ?? [], others);
      window.dispatchEvent(new Event('iem:packs'));
      onToast(`Mapa offline de ${base.name} removido do aparelho.`);
    },
    [meta.bases, packs, byBase, onToast]
  );

  const savedCount = Object.keys(packs).length;
  const pct = progress && progress.total > 1 ? Math.round((progress.done / progress.total) * 100) : null;

  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-muted">
        Baixe as bases onde você trabalha enquanto tem Wi-Fi. Sem sinal, o IEM abre normalmente, mostra o mapa
        salvo, os ativos e a sua posição pelo GPS.
      </p>

      {!installed && (
        <div className="rounded-xl border border-line bg-canvas p-3 text-xs text-ink-2">
          {installEvt ? (
            <button
              onClick={async () => {
                await installEvt.prompt();
                setInstallEvt(null);
              }}
              className="flex h-9 w-full items-center justify-center rounded-lg bg-brand text-[13px] font-semibold text-white hover:bg-brand-700"
            >
              Instalar o IEM na tela inicial
            </button>
          ) : isIos() ? (
            <p>
              <strong className="font-semibold text-ink">No iPhone:</strong> toque em Compartilhar e depois em{' '}
              <strong className="font-semibold text-ink">Adicionar à Tela de Início</strong>. Instalado, o iPhone não
              apaga os mapas salvos.
            </p>
          ) : (
            <p>
              Instale o IEM pelo menu do navegador (<strong className="font-semibold text-ink">Instalar app</strong> ou{' '}
              <strong className="font-semibold text-ink">Adicionar à tela inicial</strong>) para abrir sem internet como
              um aplicativo.
            </p>
          )}
        </div>
      )}

      <ul className="space-y-2">
        {meta.bases.map((b) => {
          const saved = packs[b.slug];
          const isBusy = busy === b.slug;
          const est = (estimates[b.slug] ?? 0) * AVG_TILE_KB * 1000;
          return (
            <li key={b.slug} className="rounded-xl border border-line p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                    {saved && <IconCheck size={15} className="shrink-0 text-ok" />}
                    {b.name}
                  </p>
                  <p className="text-xs text-muted">
                    {saved
                      ? `Salva em ${new Date(saved.savedAt).toLocaleDateString('pt-BR')}, ${fmtBytes(saved.bytes)}`
                      : `Cerca de ${fmtBytes(est)} para baixar`}
                  </p>
                </div>
                {!isBusy && (
                  <div className="flex shrink-0 gap-1.5">
                    {saved && (
                      <button
                        onClick={() => remove(b.slug)}
                        className="h-8 rounded-lg border border-line px-2.5 text-xs font-medium text-ink-2 hover:border-danger hover:text-danger"
                      >
                        Remover
                      </button>
                    )}
                    <button
                      onClick={() => download(b.slug)}
                      disabled={!online || busy !== null}
                      className="h-8 rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-40"
                      title={online ? undefined : 'Conecte-se à internet para baixar'}
                    >
                      {saved ? 'Atualizar' : 'Baixar'}
                    </button>
                  </div>
                )}
              </div>
              {isBusy && progress && (
                <div className="mt-2.5">
                  <div className="mb-1 flex items-center justify-between text-[11.5px] text-muted">
                    <span>{progress.phase}</span>
                    <span className="tabular-nums">
                      {pct !== null ? `${pct}%` : ''} {progress.bytes ? fmtBytes(progress.bytes) : ''}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line-soft">
                    <div
                      className="h-full rounded-full bg-signal transition-[width] duration-300"
                      style={{ width: `${pct ?? 4}%` }}
                    />
                  </div>
                  <button
                    onClick={() => abortRef.current?.abort()}
                    className="mt-2 flex items-center gap-1 text-xs font-medium text-muted hover:text-danger"
                  >
                    <IconClose size={13} />
                    Cancelar
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <p className="text-[11.5px] text-muted">
        {savedCount === 0
          ? 'Nenhuma base salva ainda.'
          : `${savedCount} ${savedCount === 1 ? 'base salva' : 'bases salvas'}.`}
        {usage && usage.quota > 0 && ` Espaço usado pelo IEM: ${fmtBytes(usage.usage)}.`}
        {!online && ' Sem internet agora: downloads ficam disponíveis quando o sinal voltar.'}
      </p>
      <p className="text-[11.5px] text-muted">
        O mapa salvo vale para os estilos Detalhado e Claro. A imagem de satélite precisa de internet.
      </p>
    </div>
  );
}

export function offlineAsideLabel(packs: Record<string, OfflinePack>, total: number) {
  const n = Object.keys(packs).length;
  return n ? `${n} de ${total} salvas` : 'Nenhuma salva';
}

