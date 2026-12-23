import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Plus, ShieldCheck, Trophy } from 'lucide-react';
import { REAL_TEAMS_2026, createInitialDrivers2026 } from '../../data/universe';
import { computeCarOverall, formatMoney } from '../../engine/economy';
import { CurrencyCode } from '../../types/game';
import { TeamLogoSvg } from '../ui/TeamLogoSvg';
import { CarLiverySvg } from '../ui/CarLiverySvg';

interface CareerStartProps {
  currency: CurrencyCode;
  onSelectRealTeam: (teamId: string, currency: CurrencyCode) => void;
  onCreateCustomTeam: () => void;
  onBack: () => void;
}

export function CareerStart({ currency: initialCurr, onSelectRealTeam, onCreateCustomTeam, onBack }: CareerStartProps) {
  const [selectedId, setSelectedId] = useState<string>(REAL_TEAMS_2026[0].id);
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurr);
  const drivers = createInitialDrivers2026();
  const selected = REAL_TEAMS_2026.find((t) => t.id === selectedId) || REAL_TEAMS_2026[0];
  const teamDrivers = drivers.filter((d) => d.contract?.teamId === selected.id);

  return (
    <div className="min-h-screen bg-[#0B0D10] text-zinc-100 flex flex-col">
      <header className="border-b border-white/10 px-5 sm:px-8 py-4 flex items-center justify-between gap-4 bg-[#0B0D10]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded border border-white/10 hover:bg-white/10 text-zinc-300"
            title="Voltar"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
              Temporada 2026 · 11 Equipes Oficiais
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-white">
              Escolha Sua Carreira
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrency((c) => (c === 'BRL' ? 'USD' : 'BRL'))}
            className="px-3 py-1.5 rounded border border-white/15 bg-[#12151C] text-xs font-mono text-zinc-200 hover:border-white/35"
          >
            Moeda: {currency === 'BRL' ? 'R$ (BRL)' : 'US$ (USD)'}
          </button>
          <button
            type="button"
            onClick={onCreateCustomTeam}
            className="px-3.5 py-2 rounded bg-white text-[#0B0D10] hover:bg-zinc-200 text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Criar Equipe Original
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Team Selection List */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
          {REAL_TEAMS_2026.map((team) => {
            const ovr = computeCarOverall(team.car);
            const isSel = team.id === selectedId;
            return (
              <button
                key={team.id}
                type="button"
                onClick={() => setSelectedId(team.id)}
                className={`text-left p-4 rounded-lg border transition-colors ${
                  isSel
                    ? 'bg-[#171B24] border-[#E11D2E]'
                    : 'bg-[#12151C] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TeamLogoSvg
                      emblem={team.logo}
                      primaryColor={team.livery.primaryColor}
                      accentColor={team.livery.accentColor}
                      size={32}
                    />
                    <div className="min-w-0">
                      <div className="font-display text-xl font-bold uppercase text-white truncate leading-none">
                        {team.name}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400 mt-0.5 truncate">
                        {team.baseCity} · PU {team.powerUnit}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-mono font-bold text-white leading-none">{ovr}</div>
                    <div className="text-[9px] font-mono uppercase text-zinc-500">OVR</div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-400 border-t border-white/10 pt-2">
                  <span>{team.difficulty}</span>
                  <span className="font-mono text-zinc-300">{formatMoney(team.budget, currency)}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Team Briefing */}
        <div className="lg:col-span-5">
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 sm:p-6 sticky top-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <TeamLogoSvg
                  emblem={selected.logo}
                  primaryColor={selected.livery.primaryColor}
                  accentColor={selected.livery.accentColor}
                  size={48}
                />
                <div>
                  <h2 className="font-display text-3xl font-bold uppercase text-white leading-none">
                    {selected.name}
                  </h2>
                  <p className="text-xs font-mono text-zinc-400 mt-1">
                    Chefe: {selected.principalName} · {selected.country}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono uppercase text-zinc-300 border border-white/15 px-2 py-0.5 rounded">
                {selected.difficulty}
              </span>
            </div>

            <div className="bg-[#0B0D10] border border-white/10 rounded-md p-3">
              <CarLiverySvg livery={selected.livery} shortName={selected.shortName} number={teamDrivers[0]?.number || 1} />
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">{selected.historySummary}</p>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#0B0D10] border border-white/10 rounded p-2.5">
                <div className="text-[10px] font-mono uppercase text-zinc-500">Orçamento</div>
                <div className="text-sm font-mono font-bold text-white mt-0.5">{formatMoney(selected.budget, currency)}</div>
              </div>
              <div className="bg-[#0B0D10] border border-white/10 rounded p-2.5">
                <div className="text-[10px] font-mono uppercase text-zinc-500">Motor</div>
                <div className="text-xs font-semibold text-white mt-1 truncate">{selected.powerUnit}</div>
              </div>
              <div className="bg-[#0B0D10] border border-white/10 rounded p-2.5">
                <div className="text-[10px] font-mono uppercase text-zinc-500">Títulos</div>
                <div className="text-sm font-mono font-bold text-white mt-0.5 flex items-center justify-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" /> {selected.historyTitles}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Dupla Oficial 2026</div>
              {teamDrivers.map((d) => (
                <div key={d.id} className="flex items-center justify-between bg-[#0B0D10] border border-white/10 rounded px-3 py-2">
                  <div>
                    <span className="font-mono text-[#E11D2E] font-bold mr-2">#{d.number}</span>
                    <span className="text-sm font-semibold text-white">{d.name}</span>
                    <span className="text-xs text-zinc-500 ml-2">{d.nationality}</span>
                  </div>
                  <span className="font-mono text-xs text-zinc-300">OVR {d.stats.overall}</span>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-2 text-[11px] text-zinc-400 bg-[#0B0D10] border border-white/10 rounded px-3 py-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Dados reais verificados em {selected.verification.verifiedAt} ({selected.verification.source}). Orçamentos e atributos de desempenho são estimativas simuladas de jogo.
              </span>
            </div>

            <button
              type="button"
              onClick={() => onSelectRealTeam(selected.id, currency)}
              className="w-full py-3 bg-[#E11D2E] hover:bg-[#c81827] text-white font-display text-xl uppercase font-bold tracking-wide rounded transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-5 h-5" /> Assumir a {selected.name}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
