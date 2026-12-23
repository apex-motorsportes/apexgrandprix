import { useState } from 'react';
import { ChevronRight, Play, Plus, Trash2 } from 'lucide-react';
import { ASSETS } from '../../data/universe';
import { formatDateBR, formatMoney } from '../../engine/economy';
import { MAX_SLOTS } from '../../engine/storage';
import { CareerSlotMeta } from '../../types/game';
import { ConfirmModal } from '../ui/ConfirmModal';
import { TeamLogoSvg } from '../ui/TeamLogoSvg';

interface TitleScreenProps {
  slots: CareerSlotMeta[];
  onNewCareer: () => void;
  onCreateCustom: () => void;
  onLoadSlot: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
}

export function TitleScreen({ slots, onNewCareer, onCreateCustom, onLoadSlot, onDeleteSlot }: TitleScreenProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#0B0D10] text-zinc-100 relative overflow-hidden flex flex-col">
      {/* Hero Background */}
      <img
        src={ASSETS.heroGarage}
        alt="Garagem Apex Motorsport"
        className="absolute inset-0 w-full h-full object-cover opacity-35"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D10] via-[#0B0D10]/75 to-[#0B0D10]/55" />

      <div className="relative z-10 flex-1 flex flex-col justify-between max-w-6xl w-full mx-auto px-6 py-10 sm:py-14">
        <header className="flex items-center justify-between">
          <div className="font-mono text-xs uppercase tracking-[0.25em] text-zinc-300">
            Temporada Oficial 2026 · Simulação de Carreira
          </div>
          <div className="font-mono text-xs text-zinc-400">pt-BR · {slots.length}/{MAX_SLOTS} Slots</div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end my-auto py-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-block border-l-2 border-[#E11D2E] pl-3 text-xs font-mono uppercase tracking-[0.22em] text-[#E11D2E]">
              Edição Rebirth · 11 Equipes · 24 Circuitos
            </div>
            <h1 className="font-display text-6xl sm:text-8xl font-bold uppercase tracking-tight leading-[0.88] text-white">
              APEX
              <br />
              <span className="text-[#E11D2E]">MOTORSPORT</span>
            </h1>
            <p className="text-base sm:text-lg text-zinc-300 max-w-xl leading-relaxed">
              Assuma o comando de uma escuderia real da temporada 2026 ou funde sua própria equipe com estúdio 3D, negociações dinâmicas, engenharia completa e corridas ao vivo.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={onNewCareer}
                className="px-6 py-3.5 bg-[#E11D2E] hover:bg-[#c81827] text-white font-display text-xl uppercase font-bold tracking-wide rounded transition-colors flex items-center gap-2"
              >
                <Play className="w-5 h-5 fill-current" /> Iniciar Carreira 2026
              </button>
              <button
                type="button"
                onClick={onCreateCustom}
                className="px-5 py-3.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white font-display text-xl uppercase font-semibold tracking-wide rounded transition-colors flex items-center gap-2"
              >
                <Plus className="w-5 h-5" /> Criar Equipe Original
              </button>
            </div>
          </div>

          {/* Multi-Slot Saved Careers */}
          <div className="lg:col-span-5 bg-[#0D1016]/90 border border-white/12 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="font-display text-xl uppercase font-semibold text-white">Carreiras Salvas</span>
              <span className="text-[11px] font-mono text-zinc-400">{slots.length} de {MAX_SLOTS}</span>
            </div>

            {slots.length === 0 ? (
              <div className="py-6 text-center text-sm text-zinc-400">
                Nenhuma carreira salva ainda. Inicie uma temporada para criar seu primeiro slot.
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {slots.map((slot) => (
                  <div
                    key={slot.slotId}
                    className="flex items-center justify-between gap-2 bg-[#12161F] border border-white/10 hover:border-white/25 rounded-md p-3 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onLoadSlot(slot.slotId)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0"
                    >
                      <TeamLogoSvg
                        emblem={slot.logo}
                        primaryColor={slot.primaryColor}
                        accentColor={slot.accentColor}
                        size={36}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-lg font-bold uppercase text-white truncate leading-none">
                          {slot.teamName}
                        </div>
                        <div className="text-[11px] font-mono text-zinc-400 mt-1 truncate">
                          T{slot.season} · Etapa {slot.round}/{slot.totalRounds} · {formatMoney(slot.budget, 'BRL')}
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          Salvo em {formatDateBR(slot.savedAt)}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(slot.slotId)}
                      className="p-2 text-zinc-500 hover:text-red-400 rounded"
                      title="Excluir slot"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500 border-t border-white/10 pt-4">
          <span>Base de dados 2026 verificada com dados oficiais de equipes, pilotos e circuitos.</span>
          <span>Sem logotipos ou fotos oficiais protegidas — arte 3D e brasões originais.</span>
        </footer>
      </div>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        title="Excluir carreira salva?"
        description="Esta ação remove permanentemente o progresso deste slot de salvamento. Não é possível desfazer."
        confirmLabel="Excluir Slot"
        cancelLabel="Cancelar"
        danger
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) onDeleteSlot(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
