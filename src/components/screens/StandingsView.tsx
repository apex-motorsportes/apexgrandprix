import { useState } from 'react';
import { getSortedConstructors, getSortedDrivers } from '../../engine/career';
import { computeCarOverall } from '../../engine/economy';
import { SaveState } from '../../types/game';
import { TeamLogoSvg } from '../ui/TeamLogoSvg';

interface StandingsViewProps {
  save: SaveState;
}

export function StandingsView({ save }: StandingsViewProps) {
  const [tab, setTab] = useState<'drivers' | 'constructors'>('drivers');
  const drivers = getSortedDrivers(save);
  const teams = getSortedConstructors(save);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
            Campeonato Mundial {save.season}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white leading-none">
            Classificação Oficial
          </h1>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('drivers')}
            className={`px-4 py-2 rounded text-xs font-semibold ${tab === 'drivers' ? 'bg-[#E11D2E] text-white' : 'bg-[#12151C] border border-white/10 text-zinc-300'}`}
          >
            Pilotos ({drivers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('constructors')}
            className={`px-4 py-2 rounded text-xs font-semibold ${tab === 'constructors' ? 'bg-[#E11D2E] text-white' : 'bg-[#12151C] border border-white/10 text-zinc-300'}`}
          >
            Construtores ({teams.length})
          </button>
        </div>
      </div>

      <div className="bg-[#12151C] border border-white/10 rounded-lg overflow-x-auto">
        {tab === 'drivers' ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-zinc-500 text-left">
                <th className="py-3 px-4 w-12">Pos</th>
                <th className="py-3 px-3">Piloto</th>
                <th className="py-3 px-3">Equipe</th>
                <th className="py-3 px-3 text-center">VIT</th>
                <th className="py-3 px-3 text-center">POD</th>
                <th className="py-3 px-3 text-center">POL</th>
                <th className="py-3 px-4 text-right">PTS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {drivers.map((d, idx) => {
                const team = save.teams.find((t) => t.id === d.contract?.teamId);
                const isPlayer = team?.isPlayer;
                return (
                  <tr key={d.id} className={isPlayer ? 'bg-[#E11D2E]/10' : 'hover:bg-white/[0.02]'}>
                    <td className="py-2.5 px-4 font-mono font-bold text-white">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1 h-5 rounded-full shrink-0" style={{ backgroundColor: team?.livery.primaryColor || '#52525B' }} />
                        <span className="font-semibold text-white">{d.name}</span>
                        <span className="text-[11px] font-mono text-zinc-500">#{d.number}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-zinc-400">{team?.name || 'Agente Livre'}</td>
                    <td className="py-2.5 px-3 text-center font-mono text-zinc-300">{d.seasonWins}</td>
                    <td className="py-2.5 px-3 text-center font-mono text-zinc-300">{d.seasonPodiums}</td>
                    <td className="py-2.5 px-3 text-center font-mono text-zinc-300">{d.seasonPoles}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-white">{d.seasonPoints}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-zinc-500 text-left">
                <th className="py-3 px-4 w-12">Pos</th>
                <th className="py-3 px-3">Equipe</th>
                <th className="py-3 px-3">Motor</th>
                <th className="py-3 px-3 text-center">OVR</th>
                <th className="py-3 px-3 text-center">VIT</th>
                <th className="py-3 px-3 text-center">POD</th>
                <th className="py-3 px-4 text-right">PTS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {teams.map((t, idx) => (
                <tr key={t.id} className={t.isPlayer ? 'bg-[#E11D2E]/10' : 'hover:bg-white/[0.02]'}>
                  <td className="py-3 px-4 font-mono font-bold text-white">{idx + 1}</td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2.5">
                      <TeamLogoSvg emblem={t.logo} primaryColor={t.livery.primaryColor} accentColor={t.livery.accentColor} size={26} />
                      <span className="font-semibold text-white">{t.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-zinc-400">{t.powerUnit}</td>
                  <td className="py-3 px-3 text-center font-mono text-zinc-300">{computeCarOverall(t.car)}</td>
                  <td className="py-3 px-3 text-center font-mono text-zinc-300">{t.seasonWins}</td>
                  <td className="py-3 px-3 text-center font-mono text-zinc-300">{t.seasonPodiums}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-white">{t.seasonPoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
