import { CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import { getWeatherLabel } from '../../engine/simulation';
import { SaveState } from '../../types/game';

interface CalendarViewProps {
  save: SaveState;
}

export function CalendarView({ save }: CalendarViewProps) {
  return (
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
            Calendário Oficial · 24 Etapas
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white leading-none">
            Temporada {save.season}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Inclui o novo circuito de Madring (Madri) e os 6 fins de semana Sprint.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-mono">
          <ShieldCheck className="w-3.5 h-3.5" /> Dados verificados em 22/12/2026
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {save.calendar.map((round) => {
          const circuit = save.circuits.find((c) => c.id === round.circuitId);
          if (!circuit) return null;
          const isCurrent = round.round === save.currentRound && !round.completed;
          const winnerTeam = round.winnerTeamId ? save.teams.find((t) => t.id === round.winnerTeamId) : null;
          return (
            <div
              key={round.round}
              className={`bg-[#12151C] border rounded-lg p-4 space-y-2.5 ${
                isCurrent ? 'border-[#E11D2E]' : 'border-white/10'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className={isCurrent ? 'text-[#E11D2E] font-bold' : 'text-zinc-400'}>
                  R{String(round.round).padStart(2, '0')} · {round.dateLabel}
                </span>
                <div className="flex items-center gap-2">
                  {circuit.isSprint && (
                    <span className="text-amber-400 flex items-center gap-0.5"><Zap className="w-3 h-3" /> SPRINT</span>
                  )}
                  {round.completed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold uppercase text-white leading-none">{circuit.gpName}</div>
                <div className="text-xs text-zinc-400 mt-1">{circuit.name} · {circuit.city}</div>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 pt-2 border-t border-white/10">
                <span>{circuit.lengthKm.toFixed(3)} km · {circuit.laps}v ({circuit.corners} curvas)</span>
                <span>{getWeatherLabel(round.weatherForecast)}</span>
              </div>
              {round.completed && winnerTeam && (
                <div className="text-[11px] text-emerald-300 bg-emerald-950/25 rounded px-2.5 py-1">
                  Vencedor: <strong>{winnerTeam.name}</strong>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
