import React from 'react';
import { GameEvent } from '../../types/game';

interface EventModalProps {
  event: GameEvent | null;
  onChoose: (choiceId: string) => void;
}

const CAT_LABELS: Record<GameEvent['category'], string> = {
  sponsor: 'Patrocínio',
  driver: 'Pilotos',
  engineer: 'Engenharia',
  board: 'Diretoria',
  regulation: 'Regulamento',
  finance: 'Finanças',
  rivalry: 'Rivalidade',
};

export const EventModal: React.FC<EventModalProps> = ({ event, onChoose }) => {
  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-xl border border-white/15 bg-[#141820] p-6 sm:p-7 shadow-2xl animate-panel-in">
        <div className="text-xs font-mono-num text-[#E11D2E] mb-2">
          Decisão Estratégica · {CAT_LABELS[event.category]}
        </div>
        <h2 className="font-display text-3xl font-bold text-white leading-tight">
          {event.title}
        </h2>
        <p className="mt-3 text-sm text-zinc-300 leading-relaxed">
          {event.description}
        </p>

        <div className="mt-6 space-y-2.5">
          {event.choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => onChoose(choice.id)}
              className="w-full rounded-xl border border-white/10 bg-[#0D1015] p-4 text-left hover:border-[#E11D2E] hover:bg-[#E11D2E]/10 transition-colors group"
            >
              <div className="text-sm font-semibold text-white group-hover:text-white">
                {choice.label}
              </div>
              <div className="mt-1 text-xs font-mono-num text-zinc-400">
                {choice.hint}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
