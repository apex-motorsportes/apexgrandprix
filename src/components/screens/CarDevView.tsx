import { useState } from 'react';
import { AlertTriangle, Check, Lock, Wrench } from 'lucide-react';
import { CAR_STAT_LABELS, DEPARTMENT_LABELS, TECH_TREE } from '../../data/universe';
import { getMaxConcurrentUpgrades, getPlayerTeam, getTechAvailability } from '../../engine/career';
import { computeCarOverall, formatMoney } from '../../engine/economy';
import { DepartmentId, SaveState } from '../../types/game';

interface CarDevViewProps {
  save: SaveState;
  onStartUpgrade: (techId: string) => void;
}

const DEPARTMENTS: DepartmentId[] = [
  'aero',
  'powertrain',
  'chassis',
  'suspension',
  'vehicle_dynamics',
  'reliability',
  'strategy',
  'rd',
];

export function CarDevView({ save, onStartUpgrade }: CarDevViewProps) {
  const pt = getPlayerTeam(save);
  const [dept, setDept] = useState<DepartmentId>('aero');
  const maxSlots = getMaxConcurrentUpgrades(pt);
  const nodes = TECH_TREE.filter((n) => n.department === dept);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
            8 Departamentos Técnicos · Era 2026
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white leading-none">
            Engenharia & Desenvolvimento
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Projetos ativos: <strong className="text-white">{pt.activeUpgrades.length}/{maxSlots}</strong> · Overall atual: <strong className="text-white">{computeCarOverall(pt.car)}</strong>
          </p>
        </div>
        <div className="text-right font-mono text-sm text-zinc-300">
          Caixa: <strong className="text-white">{formatMoney(pt.budget, save.currency)}</strong>
        </div>
      </div>

      {/* Car Telemetry Bars */}
      <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3">
        {(Object.keys(pt.car) as (keyof typeof pt.car)[]).map((k) => (
          <div key={k}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-400">{CAR_STAT_LABELS[k]}</span>
              <span className="font-mono text-white font-bold">{pt.car[k]}</span>
            </div>
            <div className="h-1.5 bg-white/10 rounded overflow-hidden">
              <div className="h-full bg-[#E11D2E]" style={{ width: `${pt.car[k]}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Active Projects */}
      {pt.activeUpgrades.length > 0 && (
        <div className="bg-[#12151C] border border-amber-500/30 rounded-lg p-4 space-y-2">
          <div className="text-xs font-mono uppercase text-amber-400 flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5" /> Em Fabricação na Fábrica
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {pt.activeUpgrades.map((u) => (
              <div key={u.nodeId} className="bg-[#0B0D10] border border-white/10 rounded p-3">
                <div className="text-sm font-semibold text-white">{u.name}</div>
                <div className="text-[11px] font-mono text-zinc-400 mt-1">
                  {DEPARTMENT_LABELS[u.department]} · Restam {u.remainingRaces} corrida(s)
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Department Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {DEPARTMENTS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setDept(id)}
            className={`px-3 py-2 rounded text-xs font-medium transition-colors ${
              dept === id ? 'bg-[#E11D2E] text-white' : 'bg-[#12151C] border border-white/10 text-zinc-300 hover:border-white/25'
            }`}
          >
            {DEPARTMENT_LABELS[id]}
          </button>
        ))}
      </div>

      {/* Tech Nodes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {nodes.map((node) => {
          const avail = getTechAvailability(pt, node.id);
          const canStart = avail.status === 'available' && pt.activeUpgrades.length < maxSlots && pt.budget >= node.cost;
          return (
            <div key={node.id} className="bg-[#12151C] border border-white/10 rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[#E11D2E]">NÍVEL {node.tier}</span>
                  <span className="text-zinc-400">{node.durationRaces} corrida(s)</span>
                </div>
                <h3 className="font-display text-2xl font-bold uppercase text-white leading-tight">{node.name}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{node.description}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Object.entries(node.effects).map(([k, v]) => (
                    <span
                      key={k}
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        (v || 0) >= 0 ? 'bg-emerald-950/50 text-emerald-300' : 'bg-red-950/50 text-red-300'
                      }`}
                    >
                      {(v || 0) > 0 ? `+${v}` : v} {CAR_STAT_LABELS[k as keyof typeof pt.car]}
                    </span>
                  ))}
                </div>
                {node.tradeoffNote && (
                  <div className="flex items-start gap-1.5 text-[11px] text-amber-300 bg-amber-950/25 border border-amber-500/20 rounded p-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{node.tradeoffNote}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={!canStart}
                onClick={() => onStartUpgrade(node.id)}
                className={`w-full py-2.5 rounded text-xs font-semibold flex items-center justify-center gap-1.5 ${
                  avail.status === 'unlocked'
                    ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-500/30'
                    : avail.status === 'developing'
                    ? 'bg-amber-900/40 text-amber-300 border border-amber-500/30'
                    : canStart
                    ? 'bg-[#E11D2E] hover:bg-[#c81827] text-white'
                    : 'bg-white/5 text-zinc-500 border border-white/10'
                }`}
              >
                {avail.status === 'unlocked' ? (
                  <><Check className="w-3.5 h-3.5" /> Concluído</>
                ) : avail.status === 'developing' ? (
                  'Em Desenvolvimento'
                ) : avail.status === 'locked' ? (
                  <><Lock className="w-3.5 h-3.5" /> Requer nível anterior</>
                ) : (
                  `Desenvolver (${formatMoney(node.cost, save.currency)})`
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
