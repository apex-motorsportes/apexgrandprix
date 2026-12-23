import { useState } from 'react';
import { Award, Download, Trash2, Trophy } from 'lucide-react';
import { formatMoney } from '../../engine/economy';
import { SaveState } from '../../types/game';
import { ConfirmModal } from '../ui/ConfirmModal';

interface HistoryViewProps {
  save: SaveState;
  onExportJson: () => void;
  onDeleteCurrentSlot: () => void;
  onAdvanceSeason: () => void;
}

export function HistoryView({ save, onExportJson, onDeleteCurrentSlot, onAdvanceSeason }: HistoryViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const allCompleted = save.calendar.every((c) => c.completed);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
            Legado & Persistência Multi-Slot
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white leading-none">
            Histórico & Salvamento
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onExportJson}
            className="px-3.5 py-2 rounded bg-white/10 hover:bg-white/20 text-xs font-medium text-white flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Exportar JSON
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="px-3.5 py-2 rounded border border-red-500/40 hover:bg-red-950/40 text-xs font-medium text-red-300 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Excluir Esta Carreira
          </button>
        </div>
      </div>

      {allCompleted && (
        <div className="bg-[#E11D2E]/15 border border-[#E11D2E]/40 rounded-lg p-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="text-sm text-white font-medium">
            Todas as {save.calendar.length} etapas de {save.season} foram concluídas!
          </div>
          <button
            type="button"
            onClick={onAdvanceSeason}
            className="px-4 py-2 bg-[#E11D2E] hover:bg-[#c81827] text-white text-sm font-semibold rounded"
          >
            Avançar para Temporada {save.season + 1}
          </button>
        </div>
      )}

      {/* Milestones */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl uppercase font-bold text-white flex items-center gap-2">
          <Award className="w-5 h-5 text-[#E11D2E]" /> Marcos da Carreira
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {save.milestones.map((m) => (
            <div key={m.id} className="bg-[#12151C] border border-white/10 rounded-lg p-4">
              <div className="text-[10px] font-mono text-[#E11D2E] uppercase">T{m.season} · Etapa {m.round}</div>
              <div className="font-semibold text-white mt-0.5">{m.title}</div>
              <p className="text-xs text-zinc-400 mt-1">{m.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Regulations Summary */}
      <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-2">
        <div className="text-xs font-mono uppercase text-[#E11D2E]">{save.regulations.name}</div>
        <p className="text-sm text-zinc-300">{save.regulations.description}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-xs text-zinc-400 font-mono">
          <div>Propulsão: {save.regulations.hybridSplit}</div>
          <div>Classificação: {save.regulations.qualiFormatNote}</div>
        </div>
      </div>

      {/* Archived Seasons */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl uppercase font-bold text-white flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" /> Temporadas Arquivadas
        </h2>
        {save.history.length === 0 ? (
          <p className="text-sm text-zinc-500 bg-[#12151C] border border-white/10 rounded-lg p-5">
            Conclua sua primeira temporada para gravar os resultados no Hall da Fama.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {save.history.map((h) => (
              <div key={h.season} className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="font-display text-2xl font-bold text-white">Temporada {h.season}</span>
                  <span className="font-mono text-xs text-[#E11D2E]">Sua Equipe: P{h.playerConstructorPos} ({h.playerPoints} pts)</span>
                </div>
                <div className="text-xs text-zinc-300 space-y-1">
                  <div>Campeão Pilotos: <strong className="text-white">{h.championDriverName}</strong></div>
                  <div>Campeão Construtores: <strong className="text-white">{h.championTeamName}</strong></div>
                  <div>Saldo Financeiro: <strong className={h.financeSummary.net >= 0 ? 'text-emerald-400' : 'text-red-400'}>{formatMoney(h.financeSummary.net, save.currency)}</strong></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmDelete}
        title="Excluir carreira atual?"
        description="Esta ação apaga permanentemente o progresso deste slot do navegador. Exporte um backup JSON antes se desejar guardar."
        confirmLabel="Excluir"
        cancelLabel="Cancelar"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          onDeleteCurrentSlot();
        }}
      />
    </div>
  );
}
