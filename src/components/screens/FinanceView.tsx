import { AlertTriangle, X } from 'lucide-react';
import { getPlayerTeam } from '../../engine/career';
import { formatMoney, getOperationsCost } from '../../engine/economy';
import { SaveState, SponsorOffer } from '../../types/game';

interface FinanceViewProps {
  save: SaveState;
  onSignSponsor: (offer: SponsorOffer) => void;
  onCancelSponsor: (offerId: string) => void;
}

export function FinanceView({ save, onSignSponsor, onCancelSponsor }: FinanceViewProps) {
  const pt = getPlayerTeam(save);
  const opsCost = getOperationsCost(pt);
  const salaryCost = save.drivers
    .filter((d) => d.contract?.teamId === pt.id)
    .reduce((s, d) => s + (d.contract?.salaryPerRace || 0), 0);
  const sponsorIncome = save.sponsors.reduce((s, sp) => s + sp.offer.perRaceBase, 0);
  const projPerRace = sponsorIncome - opsCost - salaryCost;

  return (
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-4">
        <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
          Economia Centralizada · {save.currency === 'BRL' ? 'Reais (R$)' : 'Dólares (US$)'}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white leading-none">
          Finanças & Patrocinadores
        </h1>
      </div>

      {pt.budget < 2000000 && (
        <div className="bg-amber-950/30 border border-amber-500/40 rounded-lg px-4 py-3 flex items-center gap-2.5 text-sm text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Alerta financeiro: o caixa está reduzido. Feche novos patrocínios antes de investir em grandes projetos de P&D.</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#12151C] border border-white/10 rounded-lg p-4">
          <div className="text-[10px] font-mono uppercase text-zinc-500">Caixa Atual</div>
          <div className="font-display text-3xl font-bold text-white mt-0.5">{formatMoney(pt.budget, save.currency)}</div>
        </div>
        <div className="bg-[#12151C] border border-white/10 rounded-lg p-4">
          <div className="text-[10px] font-mono uppercase text-zinc-500">Receita Base / Etapa</div>
          <div className="font-display text-3xl font-bold text-emerald-400 mt-0.5">+{formatMoney(sponsorIncome, save.currency)}</div>
        </div>
        <div className="bg-[#12151C] border border-white/10 rounded-lg p-4">
          <div className="text-[10px] font-mono uppercase text-zinc-500">Custos Fixos / Etapa</div>
          <div className="font-display text-3xl font-bold text-red-400 mt-0.5">-{formatMoney(opsCost + salaryCost, save.currency)}</div>
        </div>
        <div className="bg-[#12151C] border border-white/10 rounded-lg p-4">
          <div className="text-[10px] font-mono uppercase text-zinc-500">Balanço Sem Premiação</div>
          <div className={`font-display text-3xl font-bold mt-0.5 ${projPerRace >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {projPerRace >= 0 ? '+' : ''}{formatMoney(projPerRace, save.currency)}
          </div>
        </div>
      </div>

      {/* Active Sponsors */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl uppercase font-bold text-white">Patrocinadores Ativos ({save.sponsors.length}/3)</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {save.sponsors.map((sp) => (
            <div key={sp.offer.id} className="bg-[#12151C] border border-white/10 rounded-lg p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display text-xl font-bold uppercase text-white">{sp.offer.name}</div>
                  <div className="text-xs text-zinc-400">{sp.offer.sector} · Meta: {sp.offer.objectiveLabel}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onCancelSponsor(sp.offer.id)}
                  className="text-zinc-500 hover:text-red-400"
                  title="Rescindir contrato"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-xs font-mono text-zinc-300 pt-2 border-t border-white/10 space-y-0.5">
                <div>Fixo/corrida: {formatMoney(sp.offer.perRaceBase, save.currency)}</div>
                <div>Bônus meta: {formatMoney(sp.offer.objectiveBonus, save.currency)}</div>
                <div className="text-zinc-500">Restam {sp.racesRemaining} etapas · {sp.objectivesMet} metas batidas</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Available Offers */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl uppercase font-bold text-white">Propostas Comerciais Disponíveis</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {save.availableSponsors.map((offer) => {
            const eligible = pt.reputation >= offer.minReputation && save.sponsors.length < 3;
            return (
              <div key={offer.id} className="bg-[#12151C] border border-white/10 rounded-lg p-4 space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xl uppercase font-bold text-white">{offer.name}</span>
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: offer.accentColor }} />
                  </div>
                  <div className="text-xs text-zinc-400">{offer.sector} · {offer.durationRaces} etapas</div>
                </div>
                <div className="text-xs font-mono text-zinc-300 space-y-0.5 bg-[#0B0D10] rounded p-2.5">
                  <div>Assinatura: {formatMoney(offer.signingBonus, save.currency)}</div>
                  <div>Base/corrida: {formatMoney(offer.perRaceBase, save.currency)}</div>
                  <div>Meta ({offer.objectiveLabel}): +{formatMoney(offer.objectiveBonus, save.currency)}</div>
                </div>
                <button
                  type="button"
                  disabled={!eligible}
                  onClick={() => onSignSponsor(offer)}
                  className="w-full py-2 rounded text-xs font-semibold bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-40 text-white"
                >
                  {pt.reputation < offer.minReputation
                    ? `Requer Reputação ${offer.minReputation}+`
                    : save.sponsors.length >= 3
                    ? 'Limite de 3 ativos'
                    : 'Assinar Contrato'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ledger */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl uppercase font-bold text-white">Livro-Caixa Recente</h2>
        <div className="bg-[#12151C] border border-white/10 rounded-lg overflow-hidden">
          {save.ledger.length === 0 ? (
            <p className="p-4 text-sm text-zinc-500">Nenhuma movimentação registrada ainda nesta temporada.</p>
          ) : (
            <div className="divide-y divide-white/5 max-h-72 overflow-y-auto">
              {save.ledger.map((e) => (
                <div key={e.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-zinc-200">{e.label}</div>
                    <div className="text-[10px] font-mono text-zinc-500">{e.dateLabel} · R{e.round}</div>
                  </div>
                  <span className={`font-mono font-bold ${e.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {e.amount >= 0 ? '+' : ''}{formatMoney(e.amount, save.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
