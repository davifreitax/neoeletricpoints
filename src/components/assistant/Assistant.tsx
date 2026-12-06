'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import type { Meta, PointInfo } from '@/lib/types';
import { answer, SUGGESTIONS, type AssistantAction, type AssistantReply } from '@/lib/assistant';
import { assetStyle } from '@/lib/assets';
import { fmtDistance, googleMapsRoute, type LatLon } from '@/lib/geo';
import { AssetIcon } from '@/components/ui/AssetIcon';
import { IconClose, IconLocate, IconRoute, IconSend, IconFilter } from '@/components/ui/Icons';
import { asset } from '@/lib/base';

interface Msg {
  id: number;
  role: 'user' | 'bot';
  text: string;
  reply?: AssistantReply;
  pending?: boolean;
}

/** Negrito (**x**), listas (- item) e quebras de linha. */
function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, bi) => {
        const lines = block.split('\n');
        const isList = lines.every((l) => l.startsWith('- '));
        const inline = (s: string) =>
          s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <strong key={i} className="font-semibold text-ink">
                {part.slice(2, -2)}
              </strong>
            ) : (
              <Fragment key={i}>{part}</Fragment>
            )
          );
        if (isList)
          return (
            <ul key={bi} className="my-1.5 space-y-0.5 pl-4 [list-style:disc]">
              {lines.map((l, i) => (
                <li key={i}>{inline(l.slice(2))}</li>
              ))}
            </ul>
          );
        return (
          <p key={bi} className={bi ? 'mt-2' : ''}>
            {lines.map((l, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {l.startsWith('- ') ? <>• {inline(l.slice(2))}</> : inline(l)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}

let llmStatus: Promise<boolean> | null = null;
function checkLlm(): Promise<boolean> {
  if (!llmStatus) {
    llmStatus = fetch(asset('/api/chat.php?status=1'), { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .then((j: { enabled?: boolean }) => Boolean(j.enabled))
      .catch(() => false);
  }
  return llmStatus;
}

export function Assistant({
  open,
  onClose,
  points,
  meta,
  me,
  selected,
  onAction,
}: {
  open: boolean;
  onClose: () => void;
  points: PointInfo[];
  meta: Meta | null;
  me: LatLon | null;
  selected: PointInfo | null;
  onAction: (a: AssistantAction) => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [llm, setLlm] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const seq = useRef(1);

  useEffect(() => {
    if (open) {
      checkLlm().then(setLlm);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs]);

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy || !meta) return;
    setInput('');
    const userMsg: Msg = { id: seq.current++, role: 'user', text: question };
    const reply = answer(question, { points, meta, me, selected });
    const botId = seq.current++;

    if (reply.auto) onAction(reply.auto);

    if (!llm) {
      setMsgs((m) => [...m, userMsg, { id: botId, role: 'bot', text: reply.text, reply }]);
      return;
    }

    setBusy(true);
    setMsgs((m) => [...m, userMsg, { id: botId, role: 'bot', text: '', reply, pending: true }]);
    try {
      const history = msgs.slice(-6).map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', text: m.text }));
      const res = await fetch(asset('/api/chat.php'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          facts: reply.facts,
          draft: reply.text,
          history,
          context: {
            totalAtivos: meta.totalPoints,
            bases: meta.bases.map((b) => b.name),
            usuarioLocalizado: Boolean(me),
            ativoSelecionado: selected ? `${assetStyle(selected.tipo).label} ${selected.id}` : null,
          },
        }),
      });
      const data = (await res.json()) as { reply?: string };
      const text = res.ok && data.reply ? data.reply : reply.text;
      setMsgs((m) => m.map((x) => (x.id === botId ? { ...x, text, pending: false } : x)));
    } catch {
      setMsgs((m) => m.map((x) => (x.id === botId ? { ...x, text: reply.text, pending: false } : x)));
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="iem-float iem-rise pointer-events-auto fixed inset-0 z-[1600] flex flex-col overflow-hidden rounded-none sm:absolute sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[min(600px,calc(100%-2rem))] sm:w-[390px] sm:rounded-[14px]"
      role="dialog"
      aria-label="Assistente IEM"
    >
      <header className="flex items-center gap-3 bg-brand px-4 py-3 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset('/brand/iem-icon-white.svg')} alt="" className="h-8 w-8" />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-tight">Assistente IEM</p>
          <p className="text-xs text-white/70">
            {llm ? 'IA conectada aos dados do mapa' : 'Responde com os dados do mapa'}
          </p>
        </div>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          aria-label="Fechar assistente"
        >
          <IconClose size={18} />
        </button>
      </header>

      <div ref={scrollRef} className="iem-scroll min-h-0 flex-1 space-y-3 overflow-y-auto bg-canvas px-3 py-4">
        {msgs.length === 0 && (
          <div className="px-1">
            <p className="text-[13.5px] text-ink-2">
              Pergunte sobre qualquer ativo da rede. Eu localizo no mapa, conto equipamentos por cidade ou alimentador e
              preparo a rota até o local.
            </p>
            <div className="mt-3 flex flex-col items-start gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  className="rounded-full border border-line bg-paper px-3 py-1.5 text-left text-[13px] text-brand hover:border-signal"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {msgs.map((m) =>
          m.role === 'user' ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2 text-[13.5px] text-white">{m.text}</p>
            </div>
          ) : (
            <div key={m.id} className="max-w-[92%]">
              <div className="rounded-2xl rounded-bl-md border border-line bg-paper px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink-2">
                {m.pending ? (
                  <span className="iem-typing inline-flex gap-1 py-1 text-lg leading-none text-muted" aria-label="Escrevendo">
                    <span>•</span>
                    <span>•</span>
                    <span>•</span>
                  </span>
                ) : (
                  <RichText text={m.text} />
                )}
              </div>
              {!m.pending && m.reply?.points && m.reply.points.length > 0 && (
                <ul className="mt-1.5 overflow-hidden rounded-xl border border-line bg-paper">
                  {m.reply.points.map((p, i) => (
                    <li key={p.idx} className="border-b border-line-soft last:border-0">
                      <button
                        onClick={() => onAction({ kind: 'select', point: p })}
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-signal-soft"
                      >
                        <AssetIcon tipo={p.tipo} size={24} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-ink">{p.id}</span>
                          <span className="block truncate text-xs text-muted">
                            {assetStyle(p.tipo).label}
                            {p.cidade ? `, ${p.cidade}` : ''}
                          </span>
                        </span>
                        {m.reply?.distances?.[i] !== undefined && (
                          <span className="shrink-0 text-xs tabular-nums text-muted">
                            {fmtDistance(m.reply.distances[i])}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {!m.pending && m.reply?.actions && m.reply.actions.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {m.reply.actions.map((a, i) =>
                    a.kind === 'route' ? (
                      <a
                        key={i}
                        href={googleMapsRoute([a.point.lat, a.point.lon], me)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-[13px] font-medium text-white hover:bg-brand-700"
                      >
                        <IconRoute size={15} />
                        Gerar rota até {a.point.id}
                      </a>
                    ) : (
                      <button
                        key={i}
                        onClick={() => onAction(a)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-[13px] font-medium text-brand hover:border-signal"
                      >
                        {a.kind === 'locate' ? <IconLocate size={15} /> : <IconFilter size={15} />}
                        {a.kind === 'locate' ? 'Usar minha localização' : 'label' in a ? a.label : 'Abrir'}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          )
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex items-end gap-2 border-t border-line bg-paper p-3"
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              ask(input);
            }
          }}
          rows={1}
          placeholder={meta ? 'Pergunte sobre a rede…' : 'Aguarde o carregamento dos dados…'}
          disabled={!meta}
          className="max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-line bg-canvas px-3 py-2.5 text-[14px] text-ink outline-none placeholder:text-muted focus:border-signal focus:bg-paper"
        />
        <button
          type="submit"
          disabled={!input.trim() || busy || !meta}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white hover:bg-brand-700 disabled:opacity-40"
          aria-label="Enviar"
        >
          <IconSend size={17} />
        </button>
      </form>
    </div>
  );
}
