import { ArrowRight, Brain, Flag, MapPin, Mic, Palette, ShieldCheck, Wrench } from 'lucide-react';
import { ASSETS } from '../../data/universe';
import { getPlayerTeam, getSortedConstructors } from '../../engine/career';
import { computeCarOverall, formatMoney } from '../../engine/economy';
import { getWeatherLabel } from '../../engine/simulation';
import { EventChoice, GameEvent, NavSection, SaveState } from '../../types/game';
import { CarLiverySvg } from '../ui/CarLiverySvg';
import { Sparkline } from '../ui/Sparkline';

interface HeadquartersProps {
  save: SaveState;
  onNavigate: (section: NavSection) => void;
  onChooseEvent: (event: GameEvent, choice: EventChoice) => void;
  onAdvanceSeason: () => void;
}

export function Headquarters({ save, onNavigate, onChooseEvent, onAdvanceSeason }: HeadquartersProps) {
  const pt = getPlayerTeam(save);
  const sortedCons = getSortedConstructors(save);
  const pos = sortedCons.findIndex((t) => t.id === pt.id) + 1;
  const carOvr = computeCarOverall(pt.car);
  const round = save.calendar[save.currentRound - 1];
  const circuit = save.circuits.find((c) => c.id === round?.circuitId) || save.circuits[0];
  const allCompleted = save.calendar.every((c) => c.completed);
  const teamDrivers = save.drivers.filter((d) => d.contract?.teamId === pt.id);

  return (
    <div className="space-y-6">
      {/* Season Complete Banner */}
      {allCompleted && (
        <div className="bg-[#E11D2E]/15 border border-[#E11D2E]/50 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase text-[#E11D2E]">Campeonato Encerrado</div>
            <h2 className="font-display text-2xl uppercase font-bold text-white">
              Temporada {save.season} Finalizada — P{pos} nos Construtores
            </h2>
            <p className="text-sm text-zinc-300">Inicie a temporada {save.season + 1} para evoluir pilotos e receber o bônus anual.</p>
          </div>
          <button
            type="button"
            onClick={onAdvanceSeason}
            className="px-5 py-2.5 bg-[#E11D2E] hover:bg-[#c81827] text-white font-display text-lg uppercase font-bold rounded shrink-0"
          >
            Iniciar {save.season + 1}
          </button>
        </div>
      )}

      {/* Pending Paddock Event Modal Card */}
      {save.pendingEvent && (
        <div className="bg-[#171216] border border-amber-500/40 rounded-lg p-5 space-y-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400">Decisão Crítica de Paddock</span>
            <h2 className="font-display text-2xl uppercase font-bold text-white mt-0.5">{save.pendingEvent.title}</h2>
            <p className="text-sm text-zinc-300 mt-1">{save.pendingEvent.description}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {save.pendingEvent.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onChooseEvent(save.pendingEvent!, ch)}
                className="text-left p-3.5 rounded bg-[#0B0D10] border border-white/15 hover:border-[#E11D2E] transition-colors"
              >
                <div className="text-sm font-semibold text-white">{ch.label}</div>
                <div className="text-[11px] font-mono text-zinc-400 mt-1">{ch.hint}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Next Race Hero Card */}
      <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#12151C]">
        <img src={ASSETS.trackAerial} alt={circuit.name} className="absolute inset-0 w-full h-full object-cover opacity-22" />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-wider">
              <span className="text-[#E11D2E] font-bold">Etapa {save.currentRound} de {save.calendar.length}</span>
              <span className="text-zinc-400">{round?.dateLabel}</span>
              {circuit.isSprint && <span className="text-amber-400">Sprint Weekend</span>}
              <span className="text-zinc-300">Clima: {getWeatherLabel(round?.weatherForecast || 'dry')}</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white leading-none">
              {circuit.gpName}
            </h1>
            <p className="text-sm text-zinc-300">
              {circuit.name} · {circuit.city}, {circuit.country} · {circuit.lengthKm.toFixed(3)} km · {circuit.laps} voltas oficiais ({circuit.simLaps} voltas simuladas)
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{circuit.verification.source} · Verificado em {circuit.verification.verifiedAt}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            {!allCompleted && (
              <button
                type="button"
                onClick={() => onNavigate('race')}
                className="px-6 py-3.5 bg-[#E11D2E] hover:bg-[#c81827] text-white font-display text-xl uppercase font-bold tracking-wide rounded flex items-center gap-2 transition-colors"
              >
                <Flag className="w-5 h-5" /> Ir para Fim de Semana <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Construtores', value: `P${pos}`, sub: `${pt.seasonPoints} pts` },
          { label: 'Caixa Disponível', value: formatMoney(pt.budget, save.currency), sub: pt.budget < 2000000 ? 'Atenção: Caixa baixo' : 'Operação estável' },
          { label: 'Overall do Carro', value: `${carOvr}`, sub: `${pt.activeUpgrades.length} projeto(s) ativo(s)` },
          { label: 'Confiança Diretoria', value: `${pt.boardConfidence}%`, sub: `Reputação ${pt.reputation}/100` },
        ].map((k) => (
          <div key={k.label} className="bg-[#12151C] border border-white/10 rounded-lg p-4">
            <div className="text-[11px] font-mono uppercase text-zinc-500">{k.label}</div>
            <div className="font-display text-3xl font-bold text-white tabular-nums mt-0.5">{k.value}</div>
            <div className="text-xs text-zinc-400 mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Car Showcase + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl uppercase font-bold text-white">Chassi 2026 · {pt.name}</h2>
              <p className="text-xs text-zinc-400">PU {pt.powerUnit} · {pt.baseCity}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('studio_3d')}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded text-xs font-medium text-white flex items-center gap-1.5"
            >
              <Palette className="w-3.5 h-3.5" /> Abrir Estúdio 3D
            </button>
          </div>
          <div className="bg-[#0B0D10] border border-white/10 rounded-lg p-4">
            <CarLiverySvg livery={pt.livery} shortName={pt.shortName} number={teamDrivers[0]?.number || 1} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {teamDrivers.map((d) => (
              <div key={d.id} className="bg-[#0B0D10] border border-white/10 rounded p-3 flex items-center justify-between">
                <div>
                  <span className="font-mono text-[#E11D2E] font-bold mr-2">#{d.number}</span>
                  <span className="font-semibold text-sm text-white">{d.name}</span>
                  <div className="text-[11px] text-zinc-500 mt-0.5">Moral {d.morale}% · {d.seasonPoints} pts</div>
                </div>
                <span className="font-mono text-sm font-bold text-zinc-200">{d.stats.overall}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Objectives & Shortcuts */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-3">
            <h2 className="font-display text-xl uppercase font-bold text-white">Metas da Temporada {save.season}</h2>
            <div className="space-y-3">
              {save.objectives.map((o) => {
                const met = o.type === 'constructor_pos' ? o.current <= o.target : o.current >= o.target;
                const pct = o.type === 'constructor_pos'
                  ? met ? 100 : Math.max(10, Math.round((o.target / o.current) * 100))
                  : Math.min(100, Math.round((o.current / o.target) * 100));
                return (
                  <div key={o.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className={met ? 'text-emerald-400 font-semibold' : 'text-zinc-300'}>{o.label}</span>
                      <span className="font-mono text-zinc-400">{formatMoney(o.reward, save.currency)}</span>
                    </div>
                    <div className="h-1.5 bg-white/10 rounded overflow-hidden">
                      <div className={`h-full ${met ? 'bg-emerald-500' : 'bg-[#E11D2E]'}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-lg uppercase font-bold text-white">Evolução do Carro</span>
              <span className="text-xs font-mono text-zinc-400">OVR {carOvr}</span>
            </div>
            <Sparkline values={save.carStatHistory.map((h) => h.overall)} color="#E11D2E" height={60} />
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('intel_center')}
                className="p-2.5 rounded bg-[#0B0D10] border border-white/10 hover:border-[#E11D2E]/50 text-xs font-medium text-zinc-200 flex items-center justify-center gap-1.5"
              >
                <Brain className="w-3.5 h-3.5 text-[#E11D2E]" /> Central IA
              </button>
              <button
                type="button"
                onClick={() => onNavigate('circuits')}
                className="p-2.5 rounded bg-[#0B0D10] border border-white/10 hover:border-[#E11D2E]/50 text-xs font-medium text-zinc-200 flex items-center justify-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-[#E11D2E]" /> Circuitos 3D
              </button>
              <button
                type="button"
                onClick={() => onNavigate('development')}
                className="p-2.5 rounded bg-[#0B0D10] border border-white/10 hover:border-white/25 text-xs font-medium text-zinc-200 flex items-center justify-center gap-1.5"
              >
                <Wrench className="w-3.5 h-3.5 text-[#E11D2E]" /> Engenharia
              </button>
              <button
                type="button"
                onClick={() => onNavigate('media')}
                className="p-2.5 rounded bg-[#0B0D10] border border-white/10 hover:border-white/25 text-xs font-medium text-zinc-200 flex items-center justify-center gap-1.5"
              >
                <Mic className="w-3.5 h-3.5 text-[#E11D2E]" /> Sala de Mídia
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
