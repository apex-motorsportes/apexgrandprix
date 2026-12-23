import { Palette, ShieldCheck, Trophy } from 'lucide-react';
import { AVAILABLE_STAFF } from '../../data/universe';
import { getFacilityLabel, getFacilityUpgradeCost, getPlayerTeam } from '../../engine/career';
import { computeCarOverall, formatMoney } from '../../engine/economy';
import { Facilities, NavSection, SaveState } from '../../types/game';
import { CarLiverySvg } from '../ui/CarLiverySvg';
import { TeamLogoSvg } from '../ui/TeamLogoSvg';

interface TeamViewProps {
  save: SaveState;
  onUpgradeFacility: (key: keyof Facilities) => void;
  onHireStaff: (staffId: string) => void;
  onNavigate: (s: NavSection) => void;
}

const FAC_KEYS: (keyof Facilities)[] = ['factory', 'windTunnel', 'simulator', 'pitCrew', 'medical'];

export function TeamView({ save, onUpgradeFacility, onHireStaff, onNavigate }: TeamViewProps) {
  const pt = getPlayerTeam(save);
  const ovr = computeCarOverall(pt.car);
  const teamDrivers = save.drivers.filter((d) => d.contract?.teamId === pt.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-4">
          <TeamLogoSvg emblem={pt.logo} primaryColor={pt.livery.primaryColor} accentColor={pt.livery.accentColor} size={52} />
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
              {pt.baseCity}, {pt.country} · Unidade {pt.powerUnit}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white leading-none">{pt.name}</h1>
            <p className="text-xs text-zinc-400 mt-1">Chefe: {pt.principalName} · Reputação {pt.reputation}/100 · Base de Fãs {pt.fanbase}/100</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('studio_3d')}
          className="px-4 py-2 bg-[#E11D2E] hover:bg-[#c81827] text-white text-sm font-semibold rounded flex items-center gap-2 self-start sm:self-auto"
        >
          <Palette className="w-4 h-4" /> Editar Carro no Estúdio 3D
        </button>
      </div>

      {/* Verification Notice */}
      <div className="bg-[#12151C] border border-white/10 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <span className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {pt.verification.isReal ? 'Equipe Real 2026' : 'Equipe Fictícia Original'} — {pt.verification.source} ({pt.verification.verifiedAt})
          </span>
        </span>
        <span className="flex items-center gap-1 text-zinc-300 font-mono">
          <Trophy className="w-3.5 h-3.5 text-amber-400" /> {pt.historyTitles} título(s) mundial(is) · Carro OVR {ovr}
        </span>
      </div>

      {/* Car Preview */}
      <div className="bg-[#12151C] border border-white/10 rounded-lg p-5">
        <p className="text-sm text-zinc-300 mb-4">{pt.historySummary}</p>
        <div className="bg-[#0B0D10] border border-white/10 rounded-lg p-4">
          <CarLiverySvg livery={pt.livery} shortName={pt.shortName} number={teamDrivers[0]?.number || 1} />
        </div>
      </div>

      {/* Facilities */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl uppercase font-bold text-white">Instalações da Fábrica</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {FAC_KEYS.map((key) => {
            const lvl = pt.facilities[key];
            const cost = getFacilityUpgradeCost(lvl);
            const maxed = lvl >= 5;
            return (
              <div key={key} className="bg-[#12151C] border border-white/10 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-white">{getFacilityLabel(key)}</span>
                  <span className="font-mono text-xs text-[#E11D2E]">Nível {lvl}/5</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className={`h-2 flex-1 rounded-sm ${i <= lvl ? 'bg-[#E11D2E]' : 'bg-white/10'}`} />
                  ))}
                </div>
                <button
                  type="button"
                  disabled={maxed || pt.budget < cost}
                  onClick={() => onUpgradeFacility(key)}
                  className="w-full py-2 rounded text-xs font-semibold bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white"
                >
                  {maxed ? 'Nível Máximo' : `Expandir (${formatMoney(cost, save.currency)})`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Technical Staff */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl uppercase font-bold text-white">Corpo Técnico & Contratações</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {AVAILABLE_STAFF.map((member) => {
            const hired = pt.staff.some((s) => s.id === member.id);
            const roleLabel =
              member.role === 'chief_engineer' ? 'Engenheiro-Chefe' :
              member.role === 'aero_lead' ? 'Líder de Aerodinâmica' :
              member.role === 'race_strategist' ? 'Estrategista-Chefe' : 'Chefe de Pit Stop';
            return (
              <div key={member.id} className="bg-[#12151C] border border-white/10 rounded-lg p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono uppercase text-[#E11D2E]">{roleLabel}</div>
                  <div className="font-semibold text-white">{member.name}</div>
                  <div className="text-xs text-zinc-400">{member.nationality} · Rating {member.rating} · {member.bonusDesc}</div>
                </div>
                <button
                  type="button"
                  disabled={hired || pt.budget < member.salary * 2}
                  onClick={() => onHireStaff(member.id)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold shrink-0 ${
                    hired ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-500/30' : 'bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-40 text-white'
                  }`}
                >
                  {hired ? 'Na Equipe' : formatMoney(member.salary * 2, save.currency)}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
