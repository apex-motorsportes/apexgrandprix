import { useState } from 'react';
import { SaveState } from '../../types/game';

interface NewsViewProps {
  save: SaveState;
  onReadNews: (id: string) => void;
}

export function NewsView({ save, onReadNews }: NewsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(save.news[0]?.id || null);
  const selected = save.news.find((n) => n.id === selectedId) || save.news[0];

  const handleSelect = (id: string) => {
    setSelectedId(id);
    onReadNews(id);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-4">
        <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
          Rede Interna de Jornalismo · Conteúdo Simulado
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white leading-none">
          Notícias do Paddock
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-2 max-h-[600px] overflow-y-auto pr-1">
          {save.news.map((n) => {
            const active = selected?.id === n.id;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => handleSelect(n.id)}
                className={`w-full text-left p-4 rounded-lg border transition-colors ${
                  active ? 'bg-[#181C26] border-[#E11D2E]' : 'bg-[#12151C] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-zinc-500">
                  <span>{n.category} · {n.dateLabel}</span>
                  {!n.read && <span className="text-[#E11D2E] font-bold">NOVA</span>}
                </div>
                <div className="font-semibold text-sm text-white mt-1 leading-snug">{n.headline}</div>
                <div className="text-xs text-zinc-400 mt-1 line-clamp-2">{n.summary}</div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7">
          {selected && (
            <article className="bg-[#12151C] border border-white/10 rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between text-xs font-mono text-zinc-400 border-b border-white/10 pb-3">
                <span>T{selected.season} · Etapa {selected.round} · {selected.dateLabel}</span>
                {selected.isFiction && <span className="text-amber-400 uppercase text-[10px]">Simulação Ficcional</span>}
              </div>
              <h2 className="font-display text-3xl uppercase font-bold text-white leading-tight">{selected.headline}</h2>
              <p className="text-sm font-medium text-zinc-200">{selected.summary}</p>
              <p className="text-sm text-zinc-400 leading-relaxed whitespace-pre-line">{selected.body}</p>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
