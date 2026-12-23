import { ActiveSponsor, CurrencyCode, FinancialEntry, RaceCarResult, SaveState, Team } from '../types/game';

const BRL_RATE = 5.0; // Fixed game-economy conversion rate for clean BRL display

export function formatMoney(amountUsd: number, currency: CurrencyCode = 'BRL'): string {
  const val = currency === 'BRL' ? amountUsd * BRL_RATE : amountUsd;
  const symbol = currency === 'BRL' ? 'R$ ' : 'US$ ';
  const sign = val < 0 ? '-' : '';
  const abs = Math.abs(val);
  if (abs >= 1_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000).toLocaleString('pt-BR', {
      minimumFractionDigits: abs >= 10_000_000 ? 1 : 2,
      maximumFractionDigits: abs >= 10_000_000 ? 1 : 2,
    })}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${symbol}${Math.round(abs / 1_000).toLocaleString('pt-BR')}K`;
  }
  return `${sign}${symbol}${Math.round(abs).toLocaleString('pt-BR')}`;
}

export function formatDateBR(date?: Date | string): string {
  const d = date ? (typeof date === 'string' ? new Date(date) : date) : new Date();
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function computeCarOverall(car: Team['car']): number {
  const vals = [
    car.topSpeed,
    car.aero,
    car.lowSpeedCornering,
    car.highSpeedCornering,
    car.acceleration,
    car.braking,
    car.reliability,
    car.energyEfficiency,
    car.tireWearControl,
  ];
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

export function evaluateSponsorObjective(
  sponsor: ActiveSponsor,
  playerResults: RaceCarResult[]
): boolean {
  const finished = playerResults.filter((r) => r.status === 'FINISHED');
  if (finished.length === 0) return false;
  const bestPos = Math.min(...finished.map((r) => r.position));

  switch (sponsor.offer.objectiveType) {
    case 'win': return bestPos === 1;
    case 'podium': return bestPos <= 3;
    case 'top_6': return bestPos <= 6;
    case 'top_10': return bestPos <= 10;
    case 'points_finish_both': return finished.length === 2 && finished.every((r) => r.position <= 10);
    default: return false;
  }
}

export function getPrizeMoneyForPosition(pos: number): number {
  const table = [
    1850000, 1400000, 1100000, 860000, 700000, 580000, 480000, 400000,
    330000, 270000, 220000, 185000, 165000, 150000, 135000, 120000,
    110000, 98000, 90000, 82000, 76000, 70000,
  ];
  return table[Math.max(0, Math.min(table.length - 1, pos - 1))];
}

export function getOperationsCost(team: Team): number {
  const facSum =
    team.facilities.factory +
    team.facilities.windTunnel +
    team.facilities.simulator +
    team.facilities.pitCrew +
    team.facilities.medical;
  return 185000 + facSum * 44000;
}

export function addLedgerEntry(
  state: SaveState,
  entry: Omit<FinancialEntry, 'id' | 'round' | 'season' | 'dateLabel'>
): SaveState {
  const roundDate = state.calendar[Math.max(0, Math.min(state.calendar.length - 1, state.currentRound - 1))]?.dateLabel || formatDateBR();
  const newEntry: FinancialEntry = {
    ...entry,
    id: `fin_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    round: state.currentRound,
    season: state.season,
    dateLabel: roundDate,
  };

  const sf = { ...state.seasonFinance };
  if (entry.amount >= 0) {
    if (entry.category === 'sponsor') sf.incomeSponsor += entry.amount;
    else if (entry.category === 'prize') sf.incomePrize += entry.amount;
    else sf.incomeEvents += entry.amount;
  } else {
    const abs = Math.abs(entry.amount);
    if (entry.category === 'salary' || entry.category === 'contract') sf.expenseSalaries += abs;
    else if (entry.category === 'rd') sf.expenseRd += abs;
    else if (entry.category === 'facility') sf.expenseFacilities += abs;
    else sf.expenseOperations += abs;
  }
  sf.net =
    sf.incomeSponsor +
    sf.incomePrize +
    sf.incomeEvents -
    (sf.expenseSalaries + sf.expenseRd + sf.expenseFacilities + sf.expenseOperations);

  const teams = state.teams.map((t) =>
    t.id === state.playerTeamId ? { ...t, budget: t.budget + entry.amount } : t
  );

  return {
    ...state,
    teams,
    ledger: [newEntry, ...state.ledger].slice(0, 160),
    seasonFinance: sf,
  };
}
