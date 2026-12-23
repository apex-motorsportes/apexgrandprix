import { useState } from 'react';
import { CheckCircle2, Compass, Mountain, ShieldCheck } from 'lucide-react';
import { BIOME_LABELS, getCircuitRealMeta, getElevatedCircuitPoints } from '../../data/circuitsReal';
import { SaveState } from '../../types/game';
import { Track3DCamera, Track3DViewport } from '../race/Track3DViewport';
import { Sparkline } from '../ui/Sparkline';

interface CircuitInspectorProps {
  save: SaveState;
}

export function CircuitInspector({ save }: CircuitInspectorProps) {
  const initialCircuitId =
    save.calendar[Math.max(0, save.currentRound - 1)]?.circuitId || save.circuits[0].id;
  const [selectedId, setSelectedId] = useState(initialCircuitId);
  const [cam, setCam] = useState<Track3DCamera>('aerial');
  const circuit = save.circuits.find((c) => c.id === selectedId) || save.circuits[0];
  const meta = getCircuitRealMeta(circuit.id);
  const elevated = getElevatedCircuitPoints(circuit);

  return (
    <div className="space-y-6 animate-panel-in">
      <div className="border-b border-white/10 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
            Inspeção 3D & Validação de Traçados
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white leading-none">
            Banco de Circuitos 2026
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Geometria elevada, setores oficiais, curvas de referência, bioma 3D e status de verificação de cada pista.
          </p>
        </div>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="bg-[#12151C] border border-white/15 rounded px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none"
        >
          {save.circuits.map((c, idx) => (
            <option key={c.id} value={c.id}>
              R{String(idx + 1).padStart(2, '0')} · {c.gpName} ({c.city})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Live 3D Track Preview */}
        <div className="xl:col-span-8 space-y-3">
          <Track3DViewport
            circuit={circuit}
            cars={[]}
            weather="dry"
            selectedDriverId={null}
            cameraMode={cam}
            heightClass="h-[380px] sm:h-[460px]"
          />
          <div className="flex flex-wrap gap-1.5">
            {([
              { id: 'aerial', label: 'Aérea' },
              { id: 'start', label: 'Largada & Grid' },
              { id: 'pit', label: 'Pit Lane & Boxes' },
              { id: 'corner', label: 'Curva-Chave' },
            ] as { id: Track3DCamera; label: string }[]).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setCam(btn.id)}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  cam === btn.id ? 'bg-[#E11D2E] text-white' : 'bg-[#12151C] border border-white/10 text-zinc-300 hover:border-white/25'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Circuit Validation & Technical Sheet */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase text-white leading-none">{circuit.name}</h2>
                <p className="text-xs text-zinc-400 mt-1">{circuit.city}, {circuit.country}</p>
              </div>
              <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${
                meta.validationStatus === 'referencia'
                  ? 'border-emerald-500/40 text-emerald-300 bg-emerald-950/30'
                  : meta.validationStatus === 'verificado'
                  ? 'border-sky-500/40 text-sky-300 bg-sky-950/30'
                  : 'border-amber-500/40 text-amber-300 bg-amber-950/30'
              }`}>
                {meta.validationStatus === 'referencia' ? 'Referência 3D' : meta.validationStatus === 'verificado' ? 'Verificado' : 'Aproximado'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="bg-[#0B0D10] rounded p-2.5">
                <div className="text-[10px] text-zinc-500 uppercase">Comprimento</div>
                <div className="text-white font-bold">{circuit.lengthKm.toFixed(3)} km</div>
              </div>
              <div className="bg-[#0B0D10] rounded p-2.5">
                <div className="text-[10px] text-zinc-500 uppercase">Curvas / Voltas</div>
                <div className="text-white font-bold">{circuit.corners} / {circuit.laps}v</div>
              </div>
              <div className="bg-[#0B0D10] rounded p-2.5">
                <div className="text-[10px] text-zinc-500 uppercase flex items-center gap-1"><Compass className="w-3 h-3" /> Sentido</div>
                <div className="text-white">{meta.direction}</div>
              </div>
              <div className="bg-[#0B0D10] rounded p-2.5">
                <div className="text-[10px] text-zinc-500 uppercase flex items-center gap-1"><Mountain className="w-3 h-3" /> Desnível</div>
                <div className="text-white">~{meta.elevationRangeM} m</div>
              </div>
            </div>

            <div className="text-xs text-zinc-400">
              <div><strong className="text-zinc-200">Bioma 3D:</strong> {BIOME_LABELS[meta.biome]}</div>
              <div><strong className="text-zinc-200">Coordenadas:</strong> {meta.coordinates}</div>
            </div>

            <div className="pt-2 border-t border-white/10">
              <div className="text-[10px] font-mono uppercase text-zinc-500 mb-1">Perfil de Elevação da Volta</div>
              <Sparkline values={elevated.filter((_, i) => i % 6 === 0).map((p) => Math.round(p.z * meta.elevationRangeM))} color="#38BDF8" height={60} valueSuffix="m" />
            </div>

            <div className="flex items-start gap-2 text-[11px] text-zinc-400 bg-[#0B0D10] border border-white/10 rounded p-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{circuit.verification.source} · {circuit.verification.verifiedAt}. Elementos cênicos são composições artísticas.</span>
            </div>
          </div>

          {/* Named Signature Corners */}
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-2.5">
            <h3 className="font-display text-lg uppercase font-bold text-white">Curvas & Pontos de Referência</h3>
            {meta.namedCorners.length === 0 ? (
              <p className="text-xs text-zinc-500">Consulte o mapa 3D acima para a inspeção geométrica.</p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {meta.namedCorners.map((cn) => (
                  <div key={cn.name} className="flex items-center justify-between bg-[#0B0D10] rounded px-3 py-1.5 text-xs">
                    <span className="text-zinc-200 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-[#E11D2E]" /> {cn.name}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">{cn.speed} · {Math.round(cn.progress * 100)}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
