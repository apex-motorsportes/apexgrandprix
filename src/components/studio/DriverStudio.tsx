import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { COUNTRIES, LIVERY_COLORS } from '../../data/universe';
import { CustomDriverSpec } from '../../engine/career';
import { DriverPersonality, DrivingStyle, Team } from '../../types/game';

interface DriverStudioProps {
  playerTeam: Team;
  onCreateDriver: (spec: CustomDriverSpec) => void;
}

const STAT_LABELS: { key: keyof CustomDriverSpec['stats']; label: string }[] = [
  { key: 'qualifying', label: 'Classificação' },
  { key: 'racePace', label: 'Ritmo de Corrida' },
  { key: 'consistency', label: 'Consistência' },
  { key: 'tireManagement', label: 'Controle de Pneus' },
  { key: 'wetWeather', label: 'Pista Molhada' },
  { key: 'racecraft', label: 'Ultrapassagem' },
  { key: 'technicalFeedback', label: 'Feedback Técnico' },
  { key: 'adaptability', label: 'Adaptabilidade' },
  { key: 'experience', label: 'Experiência' },
  { key: 'potential', label: 'Potencial Futuro' },
];

const BUDGET_POINTS = 760;

export function DriverStudio({ playerTeam, onCreateDriver }: DriverStudioProps) {
  const [name, setName] = useState('Gabriel Costa');
  const [code, setCode] = useState('COS');
  const [nationality, setNationality] = useState('Brasil');
  const [birthDate, setBirthDate] = useState('14/05/2004');
  const [number, setNumber] = useState(28);
  const [personality, setPersonality] = useState<DriverPersonality>('calculating');
  const [drivingStyle, setDrivingStyle] = useState<DrivingStyle>('Freio Tardio');
  const [biography, setBiography] = useState('Talento fictício formado em categorias de base europeias, conhecido pela precisão nas freadas.');
  const [assignToSeat, setAssignToSeat] = useState<'none' | '0' | '1'>('none');

  const [visuals, setVisuals] = useState({
    skinTone: '#D6A583',
    hairColor: '#2B1F19',
    helmetPrimary: playerTeam.livery.primaryColor,
    helmetSecondary: playerTeam.livery.accentColor,
    helmetVisor: '#0F172A',
    suitPrimary: playerTeam.livery.primaryColor,
    suitAccent: playerTeam.livery.accentColor,
  });

  const [stats, setStats] = useState<CustomDriverSpec['stats']>({
    qualifying: 76,
    racePace: 77,
    consistency: 74,
    tireManagement: 75,
    wetWeather: 73,
    racecraft: 76,
    technicalFeedback: 72,
    adaptability: 78,
    experience: 66,
    potential: 90,
  });

  const totalUsed = Object.values(stats).reduce((a, b) => a + b, 0);
  const remaining = BUDGET_POINTS - totalUsed;
  const ovr = Math.round(
    (stats.qualifying + stats.racePace + stats.consistency + stats.tireManagement + stats.wetWeather + stats.racecraft + stats.adaptability) / 7
  );

  const setStat = (key: keyof CustomDriverSpec['stats'], val: number) => {
    const clamped = Math.max(45, Math.min(96, val));
    const diff = clamped - stats[key];
    if (diff > remaining) return;
    setStats((prev) => ({ ...prev, [key]: clamped }));
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    onCreateDriver({
      name,
      code: code || name.slice(0, 3),
      nationality,
      birthDate,
      number,
      personality,
      drivingStyle,
      biography,
      visuals,
      stats,
      assignToSeat: assignToSeat === 'none' ? null : (Number(assignToSeat) as 0 | 1),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
            Registro Ficcional · Universo APEX
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
            Estúdio de Criação de Piloto
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Personalize capacete, macacão, histórico e atributos ligados diretamente à simulação de corrida.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSubmit}
          className="px-4 py-2 bg-[#E11D2E] hover:bg-[#c81827] text-white text-sm font-semibold rounded flex items-center gap-2 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" /> Registrar Piloto
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live Helmet & Suit Preview */}
        <div className="lg:col-span-5 bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-zinc-400">Preview Visual</span>
            <span className="text-xs font-mono text-zinc-300">OVR <strong className="text-white text-sm">{ovr}</strong></span>
          </div>

          <div className="bg-[#0B0D10] border border-white/10 rounded-lg p-6 flex flex-col items-center">
            <svg viewBox="0 0 220 260" className="w-48 h-56">
              {/* Racing Suit Torso */}
              <path
                d="M42,255 L46,162 C48,142 66,132 110,132 C154,132 172,142 174,162 L178,255 Z"
                fill={visuals.suitPrimary}
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="2"
              />
              {/* Suit diagonal accents */}
              <path d="M52,160 L110,218 L168,160 L168,178 L110,236 L52,178 Z" fill={visuals.suitAccent} />
              <rect x="94" y="132" width="32" height="16" rx="4" fill="#16191F" />
              <text x="110" y="205" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700" fontFamily="monospace">
                {playerTeam.shortName}
              </text>

              {/* Helmet */}
              <circle cx="110" cy="82" r="52" fill={visuals.helmetPrimary} stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
              <path d="M62,72 Q110,32 158,72 L152,96 Q110,72 68,96 Z" fill={visuals.helmetSecondary} />
              {/* Visor */}
              <path d="M68,78 Q110,64 152,78 L146,104 Q110,114 74,104 Z" fill={visuals.helmetVisor} stroke="#94A3B8" strokeWidth="1.5" />
              <path d="M80,82 Q110,74 138,82" stroke="rgba(255,255,255,0.35)" strokeWidth="2.5" fill="none" />
              {/* Helmet number */}
              <text x="110" y="54" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800" fontFamily="monospace">
                #{number}
              </text>
            </svg>

            <div className="text-center mt-2">
              <div className="font-display text-2xl font-bold uppercase text-white">{name || 'Piloto'}</div>
              <div className="text-xs font-mono text-zinc-400">
                {code.toUpperCase()} · {nationality} · Nasc. {birthDate}
              </div>
              <div className="text-[11px] text-amber-400 mt-1">Personagem Ficcional</div>
            </div>
          </div>

          <div className="space-y-3">
            {[
              { label: 'Capacete (Principal)', key: 'helmetPrimary' as const },
              { label: 'Capacete (Faixa)', key: 'helmetSecondary' as const },
              { label: 'Macacão (Principal)', key: 'suitPrimary' as const },
              { label: 'Macacão (Destaque)', key: 'suitAccent' as const },
            ].map((row) => (
              <div key={row.key}>
                <span className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">{row.label}</span>
                <div className="flex flex-wrap gap-1.5">
                  {LIVERY_COLORS.slice(0, 10).map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setVisuals((v) => ({ ...v, [row.key]: c.hex }))}
                      className={`w-5 h-5 rounded border ${visuals[row.key] === c.hex ? 'border-white scale-110' : 'border-white/15'}`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Profile & Stats */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-4">
            <h2 className="font-display text-lg uppercase font-semibold text-white border-b border-white/10 pb-2">
              Identidade & Contrato Inicial
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Nome Completo</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-[#0B0D10] border border-white/12 rounded px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Sigla (3 letras)</label>
                  <input maxLength={3} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="w-full bg-[#0B0D10] border border-white/12 rounded px-3 py-2 text-sm font-mono uppercase text-white focus:border-[#E11D2E] focus:outline-none" />
                </div>
                <div>
                  <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Número</label>
                  <input type="number" min={1} max={99} value={number} onChange={(e) => setNumber(Number(e.target.value))} className="w-full bg-[#0B0D10] border border-white/12 rounded px-3 py-2 text-sm font-mono text-white focus:border-[#E11D2E] focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Nacionalidade</label>
                <select value={nationality} onChange={(e) => setNationality(e.target.value)} className="w-full bg-[#0B0D10] border border-white/12 rounded px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none">
                  {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Data de Nascimento (DD/MM/AAAA)</label>
                <input value={birthDate} onChange={(e) => setBirthDate(e.target.value)} placeholder="14/05/2004" className="w-full bg-[#0B0D10] border border-white/12 rounded px-3 py-2 text-sm font-mono text-white focus:border-[#E11D2E] focus:outline-none" />
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Personalidade</label>
                <select value={personality} onChange={(e) => setPersonality(e.target.value as DriverPersonality)} className="w-full bg-[#0B0D10] border border-white/12 rounded px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none">
                  <option value="aggressive">Agressivo</option>
                  <option value="calculating">Calculista</option>
                  <option value="consistent">Consistente</option>
                  <option value="charismatic">Carismático</option>
                  <option value="hotheaded">Explosivo</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Estilo de Pilotagem</label>
                <select value={drivingStyle} onChange={(e) => setDrivingStyle(e.target.value as DrivingStyle)} className="w-full bg-[#0B0D10] border border-white/12 rounded px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none">
                  <option value="Freio Tardio">Freio Tardio</option>
                  <option value="Suave em Pneus">Suave em Pneus</option>
                  <option value="Agressivo em Curvas">Agressivo em Curvas</option>
                  <option value="Especialista em Chuva">Especialista em Chuva</option>
                  <option value="Ritmo Constante">Ritmo Constante</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Destino na Equipe</label>
              <select value={assignToSeat} onChange={(e) => setAssignToSeat(e.target.value as 'none' | '0' | '1')} className="w-full bg-[#0B0D10] border border-white/12 rounded px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none">
                <option value="none">Adicionar ao Mercado de Pilotos (Agente Livre)</option>
                <option value="0">Assento Titular #1 da {playerTeam.name}</option>
                <option value="1">Assento Titular #2 da {playerTeam.name}</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">Biografia</label>
              <textarea value={biography} onChange={(e) => setBiography(e.target.value)} rows={2} className="w-full bg-[#0B0D10] border border-white/12 rounded px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none" />
            </div>
          </div>

          <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <h2 className="font-display text-lg uppercase font-semibold text-white">Atributos de Simulação</h2>
              <span className="text-xs font-mono text-zinc-300">
                Pontos livres: <strong className={remaining < 20 ? 'text-amber-400' : 'text-emerald-400'}>{remaining}</strong>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3">
              {STAT_LABELS.map(({ key, label }) => (
                <div key={key}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-zinc-300">{label}</span>
                    <span className="font-mono text-white font-semibold tabular-nums">{stats[key]}</span>
                  </div>
                  <input
                    type="range"
                    min={45}
                    max={96}
                    value={stats[key]}
                    onChange={(e) => setStat(key, Number(e.target.value))}
                    className="w-full accent-[#E11D2E]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
