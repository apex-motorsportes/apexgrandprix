import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import {
  COUNTRIES,
  LOGO_EMBLEMS,
  TEAM_PHILOSOPHIES,
  createInitialDrivers2026,
} from '../../data/universe';
import { NewTeamConfig } from '../../engine/career';
import { formatMoney } from '../../engine/economy';
import { CurrencyCode, LogoEmblem, TeamLivery, TeamPhilosophy } from '../../types/game';
import { LiveryStudio } from '../studio/LiveryStudio';
import { TeamLogoSvg } from '../ui/TeamLogoSvg';

interface TeamCreationProps {
  currency: CurrencyCode;
  onComplete: (config: NewTeamConfig, currency: CurrencyCode) => void;
  onBack: () => void;
}

export function TeamCreation({ currency, onComplete, onBack }: TeamCreationProps) {
  const freeAgents = useMemo(() => createInitialDrivers2026().filter((d) => !d.contract), []);

  const [step, setStep] = useState<'identity' | 'livery' | 'drivers'>('identity');
  const [name, setName] = useState('Apex Racing Brasil');
  const [shortName, setShortName] = useState('APX');
  const [country, setCountry] = useState('Brasil');
  const [principalName, setPrincipalName] = useState('Marcos Almeida');
  const [logo, setLogo] = useState<LogoEmblem>('apex');
  const [philosophy, setPhilosophy] = useState<TeamPhilosophy>('aero');
  const [selectedDrivers, setSelectedDrivers] = useState<string[]>([
    freeAgents[0]?.id || '',
    freeAgents[1]?.id || '',
  ]);
  const [livery, setLivery] = useState<TeamLivery>({
    primaryColor: '#16191F',
    secondaryColor: '#E11D2E',
    accentColor: '#F3F4F6',
    gradientColor: '#27272A',
    useGradient: true,
    pattern: 'chevron',
    finish: 'metallic',
    frontWingStyle: 'accent_tips',
    rearWingStyle: 'accent_band',
    numberPlacement: 'nose_and_fin',
    sponsorPanelText: 'APEX',
  });

  const toggleDriver = (id: string) => {
    setSelectedDrivers((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const canFinish = name.trim().length >= 2 && selectedDrivers.length === 2;

  return (
    <div className="min-h-screen bg-[#0B0D10] text-zinc-100 flex flex-col">
      <header className="border-b border-white/10 px-5 sm:px-8 py-4 flex items-center justify-between gap-4 bg-[#0D1016]">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="p-2 rounded border border-white/10 hover:bg-white/10 text-zinc-300">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">Nova Escuderia 2026</div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white leading-none">
              Fundação de Equipe Original
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { id: 'identity' as const, label: '1. Identidade' },
            { id: 'livery' as const, label: '2. Carro 3D' },
            { id: 'drivers' as const, label: '3. Pilotos' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                step === s.id ? 'bg-[#E11D2E] text-white' : 'bg-white/5 text-zinc-400 hover:text-white'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-5 sm:p-8 space-y-6">
        {step === 'identity' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-[#12151C] border border-white/10 rounded-lg p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Nome da Equipe</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-[#0B0D10] border border-white/15 rounded px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none" />
                </div>
                <div>
                  <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Sigla (3)</label>
                  <input maxLength={3} value={shortName} onChange={(e) => setShortName(e.target.value.toUpperCase())} className="w-full bg-[#0B0D10] border border-white/15 rounded px-3 py-2 text-sm font-mono uppercase text-white focus:border-[#E11D2E] focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">País de Origem</label>
                  <select value={country} onChange={(e) => setCountry(e.target.value)} className="w-full bg-[#0B0D10] border border-white/15 rounded px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none">
                    {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Chefe de Equipe</label>
                  <input value={principalName} onChange={(e) => setPrincipalName(e.target.value)} className="w-full bg-[#0B0D10] border border-white/15 rounded px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none" />
                </div>
              </div>

              <div>
                <span className="text-[11px] font-mono uppercase text-zinc-400 block mb-2">Emblema Geométrico Original</span>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {LOGO_EMBLEMS.map((em) => (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => setLogo(em.id)}
                      className={`p-3 rounded border flex flex-col items-center gap-1.5 transition-colors ${
                        logo === em.id ? 'border-[#E11D2E] bg-[#E11D2E]/15' : 'border-white/10 bg-[#0B0D10] hover:border-white/25'
                      }`}
                    >
                      <TeamLogoSvg emblem={em.id} primaryColor={livery.primaryColor} accentColor={livery.secondaryColor} size={32} />
                      <span className="text-[10px] font-mono text-zinc-300">{em.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[11px] font-mono uppercase text-zinc-400 block mb-2">Filosofia de Desenvolvimento</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TEAM_PHILOSOPHIES.map((ph) => (
                    <button
                      key={ph.id}
                      type="button"
                      onClick={() => setPhilosophy(ph.id)}
                      className={`text-left p-3.5 rounded border transition-colors ${
                        philosophy === ph.id ? 'border-[#E11D2E] bg-[#E11D2E]/12' : 'border-white/10 bg-[#0B0D10] hover:border-white/25'
                      }`}
                    >
                      <div className="font-semibold text-sm text-white">{ph.label}</div>
                      <p className="text-xs text-zinc-400 mt-1">{ph.desc}</p>
                      <div className="text-[11px] font-mono text-[#E11D2E] mt-1.5">{ph.bonusText}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#12151C] border border-white/10 rounded-lg p-6 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <TeamLogoSvg emblem={logo} primaryColor={livery.primaryColor} accentColor={livery.accentColor} size={64} />
                  <div>
                    <div className="font-display text-3xl font-bold uppercase text-white leading-none">{name}</div>
                    <div className="text-xs font-mono text-zinc-400 mt-1">{shortName} · {country} · Chefe: {principalName}</div>
                  </div>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  Sua equipe entrará como a 12ª força do grid mundial 2026, disputando contra todas as 11 escuderias reais em 24 etapas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('livery')}
                className="w-full py-3 bg-[#E11D2E] hover:bg-[#c81827] text-white font-display text-xl uppercase font-bold rounded"
              >
                Avançar para Estúdio 3D
              </button>
            </div>
          </div>
        )}

        {step === 'livery' && (
          <div className="space-y-5">
            <LiveryStudio
              livery={livery}
              teamName={name}
              teamShort={shortName}
              onChange={setLivery}
              embedded
            />
            <div className="flex justify-between">
              <button type="button" onClick={() => setStep('identity')} className="px-4 py-2 border border-white/15 rounded text-sm text-zinc-300 hover:bg-white/10">
                Voltar
              </button>
              <button type="button" onClick={() => setStep('drivers')} className="px-6 py-2.5 bg-[#E11D2E] hover:bg-[#c81827] text-white font-display text-lg uppercase font-bold rounded">
                Escolher Dupla de Pilotos
              </button>
            </div>
          </div>
        )}

        {step === 'drivers' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl uppercase font-bold text-white">Selecione 2 Pilotos Iniciais (Agentes Livres)</h2>
                <p className="text-xs text-zinc-400">Talentos fictícios disponíveis para iniciar sua primeira temporada. Você poderá contratar pilotos reais depois no mercado.</p>
              </div>
              <span className="font-mono text-sm text-white">{selectedDrivers.length}/2 selecionados</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {freeAgents.map((d) => {
                const picked = selectedDrivers.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDriver(d.id)}
                    className={`text-left p-4 rounded-lg border transition-colors ${
                      picked ? 'border-[#E11D2E] bg-[#E11D2E]/12' : 'border-white/10 bg-[#12151C] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono text-xs text-[#E11D2E] mr-2">#{d.number}</span>
                        <span className="font-display text-xl font-bold uppercase text-white">{d.name}</span>
                      </div>
                      <span className="font-mono text-lg font-bold text-white">{d.stats.overall}</span>
                    </div>
                    <div className="text-xs text-zinc-400 mt-1">{d.nationality} · {d.age} anos · {d.drivingStyle}</div>
                    <p className="text-xs text-zinc-500 mt-2 line-clamp-2">{d.biography}</p>
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/10 text-[11px] font-mono">
                      <span className="text-zinc-400">POT {d.stats.potential}</span>
                      <span className="text-zinc-200">{formatMoney(d.marketValue * 0.042, currency)}/corrida</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep('livery')} className="px-4 py-2 border border-white/15 rounded text-sm text-zinc-300 hover:bg-white/10">
                Voltar ao Carro 3D
              </button>
              <button
                type="button"
                disabled={!canFinish}
                onClick={() =>
                  onComplete(
                    {
                      name,
                      shortName,
                      country,
                      principalName,
                      logo,
                      philosophy,
                      livery,
                      driverIds: [selectedDrivers[0], selectedDrivers[1]],
                    },
                    currency
                  )
                }
                className="px-6 py-3 bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-40 text-white font-display text-xl uppercase font-bold rounded flex items-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" /> Fundar {name} & Largar em 2026
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
