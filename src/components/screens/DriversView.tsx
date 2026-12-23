import { useMemo, useState } from 'react';
import { Handshake, Search, ShieldCheck, UserPlus, X } from 'lucide-react';
import { aiClient } from '../../engine/aiClient';
import { evaluateDriverOffer, getPlayerTeam } from '../../engine/career';
import { formatMoney } from '../../engine/economy';
import { Driver, NavSection, SaveState } from '../../types/game';

interface DriversViewProps {
  save: SaveState;
  onSignDriver: (
    driverId: string,
    seatIdx: 0 | 1,
    salary: number,
    years: number,
    role: 'Primeiro Piloto' | 'Segundo Piloto' | 'Igualitário'
  ) => void;
  onRenewDriver: (driverId: string, salary: number, years: number) => void;
  onNavigate: (s: NavSection) => void;
}

export function DriversView({ save, onSignDriver, onRenewDriver, onNavigate }: DriversViewProps) {
  const pt = getPlayerTeam(save);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'team' | 'free' | 'real' | 'fictional'>('all');
  const [selected, setSelected] = useState<Driver | null>(null);
  const [compareDriver, setCompareDriver] = useState<Driver | null>(null);

  // Negotiation modal state
  const [seatIdx, setSeatIdx] = useState<0 | 1>(0);
  const [offerSalary, setOfferSalary] = useState(500000);
  const [offerYears, setOfferYears] = useState(2);
  const [offerRole, setOfferRole] = useState<'Primeiro Piloto' | 'Segundo Piloto' | 'Igualitário'>('Igualitário');
  const [playerNote, setPlayerNote] = useState('');
  const [negResult, setNegResult] = useState<{ status: 'ACEITO' | 'CONTRAPROPOSTA' | 'RECUSADO'; minSalary: number; dialogue: string } | null>(null);
  const [negLoading, setNegLoading] = useState(false);

  const filtered = useMemo(() => {
    return save.drivers
      .filter((d) => {
        if (filter === 'team' && d.contract?.teamId !== pt.id) return false;
        if (filter === 'free' && d.contract !== null) return false;
        if (filter === 'real' && !d.verification.isReal) return false;
        if (filter === 'fictional' && d.verification.isReal) return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return d.name.toLowerCase().includes(q) || d.nationality.toLowerCase().includes(q) || d.code.toLowerCase().includes(q);
      })
      .sort((a, b) => b.stats.overall - a.stats.overall);
  }, [save.drivers, filter, query, pt.id]);

  const openNegotiation = (d: Driver) => {
    setSelected(d);
    setOfferSalary(Math.round(d.contract?.salaryPerRace || d.marketValue * 0.045));
    setOfferYears(2);
    setOfferRole('Igualitário');
    setPlayerNote('');
    setNegResult(null);
  };

  const handleSubmitOffer = async () => {
    if (!selected) return;
    setNegLoading(true);
    const evalRes = evaluateDriverOffer(selected, pt, offerSalary, offerYears, offerRole);
    let dialogue = evalRes.feedback;
    try {
      dialogue = await aiClient.negotiationDialogue({
        driverName: selected.name,
        teamName: pt.name,
        outcome: evalRes.status,
        offerSalary: formatMoney(offerSalary, save.currency),
        minSalary: formatMoney(evalRes.minSalary, save.currency),
        years: offerYears,
        role: offerRole,
        playerNote,
      });
    } catch {
      // Fallback to deterministic evaluation feedback text if AI endpoint is unavailable
    }
    setNegResult({ status: evalRes.status, minSalary: evalRes.minSalary, dialogue });
    setNegLoading(false);
  };

  const teamNameById = (id?: string | null) => {
    if (!id) return 'Agente Livre';
    return save.teams.find((t) => t.id === id)?.name || 'Agente Livre';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
            Grid 2026 & Academia Ficcional
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white leading-none">
            Pilotos & Mercado de Contratos
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Compare atributos, avalie pilotos reais e fictícios e negocie contratos em múltiplas rodadas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('driver_studio')}
          className="px-4 py-2 bg-[#E11D2E] hover:bg-[#c81827] text-white text-sm font-semibold rounded flex items-center gap-2 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" /> Criar Piloto
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar piloto, sigla ou país..."
            className="w-full bg-[#12151C] border border-white/12 rounded pl-9 pr-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: 'Todos' },
            { id: 'team' as const, label: 'Minha Equipe' },
            { id: 'free' as const, label: 'Agentes Livres' },
            { id: 'real' as const, label: 'Reais 2026' },
            { id: 'fictional' as const, label: 'Ficcionais' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                filter === f.id ? 'bg-[#E11D2E] text-white' : 'bg-[#12151C] border border-white/10 text-zinc-300 hover:border-white/25'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Comparison Strip */}
      {compareDriver && (
        <div className="bg-[#12151C] border border-amber-500/35 rounded-lg p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="text-xs text-zinc-300">
            Comparando com <strong className="text-white">{compareDriver.name}</strong> (OVR {compareDriver.stats.overall} · Class {compareDriver.stats.qualifying} · Corrida {compareDriver.stats.racePace} · Chuva {compareDriver.stats.wetWeather})
          </div>
          <button type="button" onClick={() => setCompareDriver(null)} className="text-xs text-zinc-400 hover:text-white flex items-center gap-1">
            <X className="w-3.5 h-3.5" /> Limpar
          </button>
        </div>
      )}

      {/* Driver Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((d) => {
          const isMine = d.contract?.teamId === pt.id;
          return (
            <div
              key={d.id}
              className={`bg-[#12151C] border rounded-lg p-4 space-y-3 ${
                isMine ? 'border-[#E11D2E]/50' : 'border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#E11D2E] font-bold">#{d.number}</span>
                    <span className="font-display text-2xl font-bold uppercase text-white leading-none">{d.name}</span>
                  </div>
                  <div className="text-xs text-zinc-400 mt-1">
                    {d.nationality} · {d.age} anos · {teamNameById(d.contract?.teamId)}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono mt-1">
                    {d.verification.isReal ? (
                      <span className="text-emerald-400 flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Real 2026</span>
                    ) : (
                      <span className="text-amber-400">Ficcional</span>
                    )}
                    <span className="text-zinc-500">· {d.drivingStyle}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-2xl font-bold text-white leading-none">{d.stats.overall}</div>
                  <div className="text-[10px] font-mono text-zinc-500">POT {d.stats.potential}</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-center bg-[#0B0D10] rounded p-2 text-[11px] font-mono">
                <div><div className="text-zinc-500 text-[9px]">CLAS</div><div className="text-white">{d.stats.qualifying}</div></div>
                <div><div className="text-zinc-500 text-[9px]">CORR</div><div className="text-white">{d.stats.racePace}</div></div>
                <div><div className="text-zinc-500 text-[9px]">PNEU</div><div className="text-white">{d.stats.tireManagement}</div></div>
                <div><div className="text-zinc-500 text-[9px]">CHUV</div><div className="text-white">{d.stats.wetWeather}</div></div>
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Valor: <strong className="text-zinc-200 font-mono">{formatMoney(d.marketValue, save.currency)}</strong></span>
                <span>Moral {d.morale}%</span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openNegotiation(d)}
                  className="flex-1 py-2 rounded bg-[#E11D2E] hover:bg-[#c81827] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Handshake className="w-3.5 h-3.5" /> {isMine ? 'Renovar' : 'Negociar'}
                </button>
                <button
                  type="button"
                  onClick={() => setCompareDriver(d)}
                  className="px-3 py-2 rounded border border-white/15 hover:bg-white/10 text-xs text-zinc-300"
                >
                  Comparar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Multi-Round Negotiation Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#12151C] border border-white/15 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-mono uppercase text-[#E11D2E]">Mesa de Negociação</div>
                <h2 className="font-display text-3xl uppercase font-bold text-white leading-none">{selected.name}</h2>
                <p className="text-xs text-zinc-400 mt-1">
                  {teamNameById(selected.contract?.teamId)}
                  {selected.contract && selected.contract.teamId !== pt.id && (
                    <> · Multa: {formatMoney(selected.contract.buyoutFee, save.currency)}</>
                  )}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Salário / Corrida</label>
                <input
                  type="number"
                  step={50000}
                  value={offerSalary}
                  onChange={(e) => setOfferSalary(Number(e.target.value))}
                  className="w-full bg-[#0B0D10] border border-white/15 rounded px-3 py-2 text-sm font-mono text-white"
                />
                <div className="text-[10px] text-zinc-500 mt-0.5">{formatMoney(offerSalary, save.currency)}</div>
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Duração</label>
                <select
                  value={offerYears}
                  onChange={(e) => setOfferYears(Number(e.target.value))}
                  className="w-full bg-[#0B0D10] border border-white/15 rounded px-3 py-2 text-sm text-white"
                >
                  <option value={1}>1 temporada</option>
                  <option value={2}>2 temporadas</option>
                  <option value={3}>3 temporadas</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Status no Cockpit</label>
                <select
                  value={offerRole}
                  onChange={(e) => setOfferRole(e.target.value as typeof offerRole)}
                  className="w-full bg-[#0B0D10] border border-white/15 rounded px-3 py-2 text-sm text-white"
                >
                  <option value="Primeiro Piloto">Primeiro Piloto</option>
                  <option value="Igualitário">Igualitário</option>
                  <option value="Segundo Piloto">Segundo Piloto</option>
                </select>
              </div>
              {selected.contract?.teamId !== pt.id && (
                <div>
                  <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Substituir Assento</label>
                  <select
                    value={seatIdx}
                    onChange={(e) => setSeatIdx(Number(e.target.value) as 0 | 1)}
                    className="w-full bg-[#0B0D10] border border-white/15 rounded px-3 py-2 text-sm text-white"
                  >
                    <option value={0}>Assento #1</option>
                    <option value={1}>Assento #2</option>
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Mensagem ao Empresário (opcional)</label>
              <input
                value={playerNote}
                onChange={(e) => setPlayerNote(e.target.value)}
                placeholder="Ex.: Prometemos desenvolvimento agressivo focado em você."
                className="w-full bg-[#0B0D10] border border-white/15 rounded px-3 py-2 text-xs text-white"
              />
            </div>

            {negResult && (
              <div
                className={`rounded-lg p-3.5 border text-sm space-y-1.5 ${
                  negResult.status === 'ACEITO'
                    ? 'bg-emerald-950/30 border-emerald-500/35 text-emerald-200'
                    : negResult.status === 'CONTRAPROPOSTA'
                    ? 'bg-amber-950/30 border-amber-500/35 text-amber-200'
                    : 'bg-red-950/30 border-red-500/35 text-red-200'
                }`}
              >
                <div className="font-mono text-xs uppercase font-bold">Resposta: {negResult.status}</div>
                <p className="text-xs leading-relaxed">“{negResult.dialogue}”</p>
                {negResult.status !== 'ACEITO' && (
                  <button
                    type="button"
                    onClick={() => setOfferSalary(negResult.minSalary)}
                    className="text-[11px] underline font-mono mt-1"
                  >
                    Ajustar para {formatMoney(negResult.minSalary, save.currency)}
                  </button>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 border border-white/15 rounded text-sm text-zinc-300">
                Fechar
              </button>
              {negResult?.status === 'ACEITO' ? (
                <button
                  type="button"
                  onClick={() => {
                    if (selected.contract?.teamId === pt.id) {
                      onRenewDriver(selected.id, offerSalary, offerYears);
                    } else {
                      onSignDriver(selected.id, seatIdx, offerSalary, offerYears, offerRole);
                    }
                    setSelected(null);
                  }}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded"
                >
                  Confirmar Assinatura
                </button>
              ) : (
                <button
                  type="button"
                  disabled={negLoading}
                  onClick={handleSubmitOffer}
                  className="px-5 py-2 bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-50 text-white text-sm font-semibold rounded"
                >
                  {negLoading ? 'Enviando oferta...' : 'Apresentar Proposta'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
