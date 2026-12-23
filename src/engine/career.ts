import {
  AVAILABLE_STAFF,
  EVENT_POOL,
  INITIAL_CIRCUITS,
  POINTS_SCALE,
  REAL_TEAMS_2026,
  SPONSOR_POOL,
  TEAM_PHILOSOPHIES,
  TECH_TREE,
  VERIFIED_DATE,
  createInitialDrivers2026,
} from '../data/universe';
import {
  CalendarRound,
  CareerMilestone,
  CurrencyCode,
  Driver,
  DriverVisuals,
  DrivingStyle,
  DriverPersonality,
  EventChoice,
  Facilities,
  GameEvent,
  GameRegulations,
  LogoEmblem,
  NewsArticle,
  RaceCarResult,
  SaveState,
  SeasonArchive,
  SeasonObjective,
  Team,
  TeamLivery,
  TeamPhilosophy,
  WeatherCondition,
} from '../types/game';
import {
  addLedgerEntry,
  computeCarOverall,
  evaluateSponsorObjective,
  formatDateBR,
  formatMoney,
  getOperationsCost,
  getPrizeMoneyForPosition,
} from './economy';

export interface NewTeamConfig {
  name: string;
  shortName: string;
  country: string;
  principalName: string;
  logo: LogoEmblem;
  philosophy: TeamPhilosophy;
  livery: TeamLivery;
  driverIds: [string, string];
}

export interface CustomDriverSpec {
  name: string;
  code: string;
  nationality: string;
  birthDate: string;
  number: number;
  personality: DriverPersonality;
  drivingStyle: DrivingStyle;
  biography: string;
  visuals: DriverVisuals;
  stats: {
    qualifying: number;
    racePace: number;
    consistency: number;
    tireManagement: number;
    wetWeather: number;
    racecraft: number;
    technicalFeedback: number;
    adaptability: number;
    experience: number;
    potential: number;
  };
  assignToSeat?: 0 | 1 | null;
}

export function getPlayerTeam(state: SaveState): Team {
  return state.teams.find((t) => t.id === state.playerTeamId) || state.teams[0];
}

export function getSortedConstructors(state: SaveState): Team[] {
  return [...state.teams].sort((a, b) => {
    if (b.seasonPoints !== a.seasonPoints) return b.seasonPoints - a.seasonPoints;
    if (b.seasonWins !== a.seasonWins) return b.seasonWins - a.seasonWins;
    return computeCarOverall(b.car) - computeCarOverall(a.car);
  });
}

export function getSortedDrivers(state: SaveState): Driver[] {
  return [...state.drivers]
    .filter((d) => d.contract !== null || d.seasonPoints > 0)
    .sort((a, b) => {
      if (b.seasonPoints !== a.seasonPoints) return b.seasonPoints - a.seasonPoints;
      if (b.seasonWins !== a.seasonWins) return b.seasonWins - a.seasonWins;
      return b.stats.overall - a.stats.overall;
    });
}

export function getFacilityLabel(key: keyof Facilities): string {
  switch (key) {
    case 'factory': return 'Fábrica & Manufatura';
    case 'windTunnel': return 'Túnel de Vento';
    case 'simulator': return 'Simulador de Corrida';
    case 'pitCrew': return 'Equipe de Pit Stop';
    case 'medical': return 'Centro Médico & Performance';
  }
}

export function getFacilityUpgradeCost(currentLevel: number): number {
  return Math.round(1850000 * Math.pow(1.62, currentLevel - 1));
}

export function getMaxConcurrentUpgrades(team: Team): number {
  if (team.facilities.factory >= 4) return 3;
  if (team.facilities.factory >= 2) return 2;
  return 1;
}

export function getTechAvailability(team: Team, techId: string): {
  status: 'unlocked' | 'developing' | 'available' | 'locked';
  missing: string[];
} {
  if (team.unlockedTech.includes(techId)) return { status: 'unlocked', missing: [] };
  if (team.activeUpgrades.some((u) => u.nodeId === techId)) return { status: 'developing', missing: [] };
  const node = TECH_TREE.find((n) => n.id === techId);
  if (!node) return { status: 'locked', missing: [] };
  const missing = (node.requires || []).filter((r) => !team.unlockedTech.includes(r));
  return { status: missing.length === 0 ? 'available' : 'locked', missing };
}

function buildCalendar(circuits = INITIAL_CIRCUITS): CalendarRound[] {
  return circuits.map((c, idx) => {
    const r = Math.random();
    let weather: WeatherCondition = 'dry';
    if (r < c.characteristics.rainChance * 0.45) weather = 'rain';
    else if (r < c.characteristics.rainChance * 0.9) weather = 'damp';
    else if (r < c.characteristics.rainChance * 1.4) weather = 'cloudy';
    return {
      round: idx + 1,
      circuitId: c.id,
      dateLabel: c.dateLabel,
      weatherForecast: weather,
      completed: false,
    };
  });
}

function defaultRegulations(): GameRegulations {
  return {
    name: 'Regulamento Técnico & Esportivo 2026',
    description:
      'Unidades de potência 50/50 (ICE + elétrica), Aerodinâmica Ativa (Modo Reta / Modo Curva) substituindo o DRS e Modo Ultrapassagem (Manual Override).',
    pointsScale: POINTS_SCALE,
    fastestLapPoint: false,
    budgetCapNote: 'Controle financeiro centralizado com custos operacionais e teto estratégico de P&D.',
    activeAeroEnabled: true,
    hybridSplit: '50% Combustão / 50% Elétrico (MGU-K)',
    qualiFormatNote: 'Q1 (22→16) · Q2 (16→10) · Q3 (Top 10 disputa a pole)',
  };
}

function buildObjectivesForTeam(team: Team, season: number): SeasonObjective[] {
  const ovr = computeCarOverall(team.car);
  if (ovr >= 88) {
    return [
      { id: `obj_pos_${season}`, label: 'Terminar no Top 2 de Construtores', target: 2, current: 1, reward: 6500000, type: 'constructor_pos' },
      { id: `obj_pts_${season}`, label: 'Marcar 320 pontos no campeonato', target: 320, current: 0, reward: 4800000, type: 'points' },
      { id: `obj_pod_${season}`, label: 'Conquistar 12 pódios', target: 12, current: 0, reward: 3600000, type: 'podiums' },
      { id: `obj_upd_${season}`, label: 'Concluir 4 atualizações técnicas', target: 4, current: 0, reward: 2200000, type: 'upgrades' },
    ];
  }
  if (ovr >= 80) {
    return [
      { id: `obj_pos_${season}`, label: 'Terminar no Top 5 de Construtores', target: 5, current: 6, reward: 5200000, type: 'constructor_pos' },
      { id: `obj_pts_${season}`, label: 'Marcar 110 pontos no campeonato', target: 110, current: 0, reward: 3400000, type: 'points' },
      { id: `obj_pod_${season}`, label: 'Conquistar 3 pódios', target: 3, current: 0, reward: 2800000, type: 'podiums' },
      { id: `obj_upd_${season}`, label: 'Concluir 4 atualizações técnicas', target: 4, current: 0, reward: 1800000, type: 'upgrades' },
    ];
  }
  return [
    { id: `obj_pos_${season}`, label: 'Terminar no Top 8 de Construtores', target: 8, current: 10, reward: 4000000, type: 'constructor_pos' },
    { id: `obj_pts_${season}`, label: 'Marcar 28 pontos no campeonato', target: 28, current: 0, reward: 2400000, type: 'points' },
    { id: `obj_pod_${season}`, label: 'Conquistar 1 pódio na temporada', target: 1, current: 0, reward: 2200000, type: 'podiums' },
    { id: `obj_upd_${season}`, label: 'Concluir 3 atualizações técnicas', target: 3, current: 0, reward: 1600000, type: 'upgrades' },
  ];
}

function hydrateTeamsWithDrivers(
  baseTeams: Omit<Team, 'driverIds'>[],
  drivers: Driver[],
  playerTeamId: string
): Team[] {
  return baseTeams.map((t, idx) => {
    const teamDrivers = drivers.filter((d) => d.contract?.teamId === t.id);
    const staffSample = idx % 2 === 0 ? [AVAILABLE_STAFF[0]] : [AVAILABLE_STAFF[4]];
    return {
      ...t,
      isPlayer: t.id === playerTeamId,
      staff: t.id === playerTeamId ? [AVAILABLE_STAFF[0], AVAILABLE_STAFF[4]] : staffSample,
      driverIds: [teamDrivers[0]?.id ?? null, teamDrivers[1]?.id ?? null],
    };
  });
}

function buildInitialSave(
  teams: Team[],
  drivers: Driver[],
  playerTeamId: string,
  slotId: string,
  currency: CurrencyCode,
  welcomeHeadline: string,
  welcomeBody: string
): SaveState {
  const playerTeam = teams.find((t) => t.id === playerTeamId) || teams[0];
  const calendar = buildCalendar(INITIAL_CIRCUITS);
  const starterSponsor = SPONSOR_POOL.find((s) => s.minReputation <= playerTeam.reputation) || SPONSOR_POOL[4];

  const welcomeNews: NewsArticle = {
    id: `news_init_${Date.now()}`,
    season: 2026,
    round: 1,
    category: 'championship',
    headline: welcomeHeadline,
    summary: `Temporada 2026 pronta para largar no ${INITIAL_CIRCUITS[0].gpName}.`,
    body: welcomeBody,
    dateLabel: calendar[0].dateLabel,
    read: false,
    isFiction: true,
  };

  return {
    version: 2,
    slotId,
    savedAt: new Date().toISOString(),
    season: 2026,
    currentRound: 1,
    playerTeamId,
    currency,
    teams,
    drivers,
    circuits: INITIAL_CIRCUITS,
    calendar,
    sponsors: [
      {
        offer: starterSponsor,
        racesRemaining: starterSponsor.durationRaces,
        earnedTotal: 0,
        objectivesMet: 0,
      },
    ],
    availableSponsors: SPONSOR_POOL.filter((s) => s.id !== starterSponsor.id),
    ledger: [],
    seasonFinance: {
      season: 2026,
      incomeSponsor: 0,
      incomePrize: 0,
      incomeEvents: 0,
      expenseSalaries: 0,
      expenseRd: 0,
      expenseFacilities: 0,
      expenseOperations: 0,
      net: 0,
    },
    news: [welcomeNews],
    interviews: [],
    pendingEvent: null,
    resolvedEventIds: [],
    rememberedDecisions: [],
    objectives: buildObjectivesForTeam(playerTeam, 2026),
    history: [],
    milestones: [
      {
        id: 'ms_start',
        season: 2026,
        round: 1,
        title: `Início no comando da ${playerTeam.name}`,
        detail: `${playerTeam.principalName} assume a direção na abertura da era 2026.`,
      },
    ],
    regulations: defaultRegulations(),
    savedLiveries: [
      {
        id: 'preset_default',
        name: `${playerTeam.name} Oficial`,
        livery: { ...playerTeam.livery },
        createdAt: formatDateBR(),
      },
    ],
    carStatHistory: [
      { label: 'T26 R1', overall: computeCarOverall(playerTeam.car), budget: playerTeam.budget },
    ],
    activeRace: null,
    settings: {
      soundEnabled: true,
      autoSave: true,
      currency,
    },
  };
}

export function createNewGameFromRealTeam(
  teamId: string,
  slotId: string,
  currency: CurrencyCode = 'BRL'
): SaveState {
  const drivers = createInitialDrivers2026();
  const teams = hydrateTeamsWithDrivers(REAL_TEAMS_2026, drivers, teamId);
  const chosen = teams.find((t) => t.id === teamId) || teams[0];
  return buildInitialSave(
    teams,
    drivers,
    chosen.id,
    slotId,
    currency,
    `${chosen.name} inicia a nova era 2026`,
    `Com o novo regulamento de unidades híbridas 50/50 e aerodinâmica ativa, você assume o comando da ${chosen.name} (${chosen.baseCity}) para as 24 etapas do campeonato mundial.`
  );
}

export function createNewGameCustom(
  config: NewTeamConfig,
  slotId: string,
  currency: CurrencyCode = 'BRL'
): SaveState {
  const drivers = createInitialDrivers2026();
  const playerTeamId = `custom_${Date.now()}`;
  const phil = TEAM_PHILOSOPHIES.find((p) => p.id === config.philosophy) || TEAM_PHILOSOPHIES[0];

  const baseCar = {
    topSpeed: 74,
    aero: 73,
    lowSpeedCornering: 72,
    highSpeedCornering: 72,
    acceleration: 74,
    braking: 73,
    reliability: 75,
    energyEfficiency: 74,
    tireWearControl: 73,
  };
  Object.entries(phil.carBonus).forEach(([k, v]) => {
    const key = k as keyof Team['car'];
    if (typeof v === 'number') baseCar[key] = Math.min(99, baseCar[key] + v);
  });

  // Assign chosen free agents
  const [d1Id, d2Id] = config.driverIds;
  const updatedDrivers = drivers.map((d) => {
    if (d.id === d1Id || d.id === d2Id) {
      return {
        ...d,
        contract: {
          teamId: playerTeamId,
          salaryPerRace: Math.round(d.marketValue * 0.042),
          yearsRemaining: 2,
          buyoutFee: Math.round(d.marketValue * 0.25),
          bonusPerPodium: Math.round(d.marketValue * 0.015),
          role: d.id === d1Id ? 'Primeiro Piloto' as const : 'Segundo Piloto' as const,
        },
      };
    }
    return d;
  });

  const playerTeam: Team = {
    id: playerTeamId,
    name: config.name.trim() || 'Apex Racing',
    shortName: (config.shortName.trim() || 'APX').toUpperCase().slice(0, 3),
    country: config.country,
    baseCity: 'Sede Independente',
    powerUnit: 'Cliente Híbrido 2026',
    principalName: config.principalName.trim() || 'Chefe de Equipe',
    logo: config.logo,
    livery: { ...config.livery },
    philosophy: config.philosophy,
    aiPersonality: 'balanced',
    difficulty: 'Desafiadora',
    isPlayer: true,
    verification: {
      isReal: false,
      source: 'Equipe Original do Jogador',
      verifiedAt: VERIFIED_DATE,
      confidence: 'ficcional',
    },
    reputation: config.philosophy === 'youth' ? 38 : 30,
    fanbase: 32,
    budget: config.philosophy === 'youth' ? 24000000 : 20000000,
    car: baseCar,
    facilities: {
      factory: 2,
      windTunnel: 2,
      simulator: config.philosophy === 'youth' ? 3 : 2,
      pitCrew: 2,
      medical: 2,
    },
    staff: [AVAILABLE_STAFF[0]],
    unlockedTech: [],
    activeUpgrades: [],
    seasonPoints: 0,
    seasonWins: 0,
    seasonPodiums: 0,
    seasonPoles: 0,
    historyTitles: 0,
    historySummary: `Nova escuderia independente fundada em ${config.country} para desafiar as gigantes do grid em 2026.`,
    driverIds: [d1Id, d2Id],
    boardConfidence: 76,
  };

  const realTeams = hydrateTeamsWithDrivers(REAL_TEAMS_2026, updatedDrivers, '');
  const teams = [playerTeam, ...realTeams];

  return buildInitialSave(
    teams,
    updatedDrivers,
    playerTeamId,
    slotId,
    currency,
    `${playerTeam.name} entra no grid mundial de 2026`,
    `Sob comando de ${playerTeam.principalName}, a novata ${playerTeam.name} encara 11 equipes estabelecidas na temporada 2026 com regulamento de aerodinâmica ativa e propulsão híbrida 50/50.`
  );
}

export function createCustomDriver(state: SaveState, spec: CustomDriverSpec): SaveState {
  const s = spec.stats;
  const ovr = Math.round(
    (s.qualifying + s.racePace + s.consistency + s.tireManagement + s.wetWeather + s.racecraft + s.adaptability) / 7
  );
  const birthParts = spec.birthDate.split('/');
  const birthYear = birthParts.length === 3 ? Number(birthParts[2]) : 2004;
  const age = Math.max(17, Math.min(48, state.season - (Number.isFinite(birthYear) ? birthYear : 2004)));

  const id = `custom_drv_${Date.now()}`;
  const pt = getPlayerTeam(state);

  const newDriver: Driver = {
    id,
    name: spec.name.trim() || 'Piloto Personalizado',
    code: (spec.code.trim() || spec.name.slice(0, 3)).toUpperCase().slice(0, 3),
    nationality: spec.nationality,
    birthDate: spec.birthDate || '15/05/2004',
    age,
    number: Math.max(1, Math.min(99, spec.number || 99)),
    personality: spec.personality,
    drivingStyle: spec.drivingStyle,
    biography: spec.biography.trim() || 'Piloto fictício criado no Estúdio de Pilotos do APEX Motorsport.',
    verification: {
      isReal: false,
      source: 'Estúdio de Pilotos APEX (Ficcional)',
      verifiedAt: VERIFIED_DATE,
      confidence: 'ficcional',
    },
    visuals: { ...spec.visuals },
    popularity: Math.max(30, Math.min(85, Math.round(ovr * 0.8))),
    marketValue: Math.round(Math.pow(ovr / 55, 4.1) * 2000000),
    morale: 86,
    fatigue: 0,
    relationshipScore: 82,
    stats: {
      overall: ovr,
      ...s,
      potential: Math.max(ovr, s.potential),
    },
    contract:
      spec.assignToSeat === 0 || spec.assignToSeat === 1
        ? {
            teamId: pt.id,
            salaryPerRace: Math.round(Math.max(180000, Math.pow(ovr / 55, 3.6) * 140000)),
            yearsRemaining: 2,
            buyoutFee: 900000,
            bonusPerPodium: 120000,
            role: spec.assignToSeat === 0 ? 'Primeiro Piloto' : 'Segundo Piloto',
          }
        : null,
    seasonPoints: 0,
    seasonWins: 0,
    seasonPodiums: 0,
    seasonPoles: 0,
    careerWins: 0,
    careerPodiums: 0,
    careerTitles: 0,
    careerPoints: 0,
    lastResults: [],
  };

  let drivers = [newDriver, ...state.drivers];
  let teams = state.teams;

  if (spec.assignToSeat === 0 || spec.assignToSeat === 1) {
    const oldId = pt.driverIds[spec.assignToSeat];
    if (oldId) {
      drivers = drivers.map((d) => (d.id === oldId ? { ...d, contract: null } : d));
    }
    teams = teams.map((t) => {
      if (t.id !== pt.id) return t;
      const nextSeats: [string | null, string | null] = [...t.driverIds] as [string | null, string | null];
      nextSeats[spec.assignToSeat!] = id;
      return { ...t, driverIds: nextSeats };
    });
  }

  const news: NewsArticle = {
    id: `news_cdrv_${Date.now()}`,
    season: state.season,
    round: state.currentRound,
    category: 'transfer',
    headline: `Novo talento fictício registrado: ${newDriver.name}`,
    summary:
      spec.assignToSeat === 0 || spec.assignToSeat === 1
        ? `${newDriver.name} assume imediatamente um assento titular na ${pt.name}.`
        : `${newDriver.name} entra no mercado de pilotos disponível para contratação.`,
    body: `${newDriver.biography} (Registro fictício criado pelo jogador — Overall ${ovr}).`,
    dateLabel: state.calendar[state.currentRound - 1]?.dateLabel || formatDateBR(),
    read: false,
    isFiction: true,
  };

  return {
    ...state,
    drivers,
    teams,
    news: [news, ...state.news].slice(0, 60),
  };
}

export function evaluateDriverOffer(
  driver: Driver,
  team: Team,
  offerSalary: number,
  years: number,
  role: 'Primeiro Piloto' | 'Segundo Piloto' | 'Igualitário'
): {
  status: 'ACEITO' | 'CONTRAPROPOSTA' | 'RECUSADO';
  minSalary: number;
  feedback: string;
} {
  const baseExpect = Math.round(driver.marketValue * 0.045);
  const repFactor = team.reputation < 45 && driver.stats.overall >= 88 ? 1.38 : team.reputation < 65 && driver.stats.overall >= 85 ? 1.16 : 0.96;
  const roleFactor = role === 'Segundo Piloto' && driver.stats.overall >= 84 ? 1.18 : role === 'Primeiro Piloto' ? 0.95 : 1.0;
  const yearsFactor = years === 3 ? 0.96 : years === 1 ? 1.06 : 1.0;
  const minSalary = Math.round(baseExpect * repFactor * roleFactor * yearsFactor);

  if (team.reputation < 38 && driver.stats.overall >= 91) {
    return {
      status: 'RECUSADO',
      minSalary,
      feedback: 'No momento busco um projeto consolidado na luta direta pelo campeonato.',
    };
  }
  if (offerSalary >= minSalary) {
    return {
      status: 'ACEITO',
      minSalary,
      feedback: `Excelente proposta para o projeto da ${team.name}. Estou pronto para assinar.`,
    };
  }
  if (offerSalary >= minSalary * 0.8) {
    return {
      status: 'CONTRAPROPOSTA',
      minSalary,
      feedback: `Tenho interesse na proposta, mas precisamos ajustar o salário por corrida para algo mais próximo do meu valor de mercado.`,
    };
  }
  return {
    status: 'RECUSADO',
    minSalary,
    feedback: 'Os valores apresentados estão abaixo das expectativas da minha gestão de carreira.',
  };
}

export function getAvailableOffersForTeam(state: SaveState): SaveState['availableSponsors'] {
  return state.availableSponsors;
}

export function applyEventChoice(state: SaveState, event: GameEvent, choice: EventChoice): SaveState {
  let next: SaveState = {
    ...state,
    pendingEvent: null,
    resolvedEventIds: [...state.resolvedEventIds, event.id],
    rememberedDecisions: [`${event.title}: ${choice.label}`, ...state.rememberedDecisions].slice(0, 15),
  };

  if (choice.budgetDelta && choice.budgetDelta !== 0) {
    next = addLedgerEntry(next, {
      label: `Decisão: ${choice.label}`,
      category: 'event',
      amount: choice.budgetDelta,
    });
  }

  next = {
    ...next,
    teams: next.teams.map((t) => {
      if (t.id !== next.playerTeamId) return t;
      const car = { ...t.car };
      if (choice.carBoost) {
        Object.entries(choice.carBoost).forEach(([k, v]) => {
          const key = k as keyof Team['car'];
          if (typeof v === 'number') car[key] = Math.max(40, Math.min(99, car[key] + v));
        });
      }
      return {
        ...t,
        car,
        reputation: Math.max(5, Math.min(100, t.reputation + (choice.reputationDelta || 0))),
        boardConfidence: Math.max(10, Math.min(100, t.boardConfidence + (choice.boardDelta || 0))),
        fanbase: Math.max(5, Math.min(100, t.fanbase + (choice.fanbaseDelta || 0))),
      };
    }),
    drivers: next.drivers.map((d) =>
      d.contract?.teamId === next.playerTeamId && choice.moraleDelta
        ? { ...d, morale: Math.max(15, Math.min(100, d.morale + choice.moraleDelta)) }
        : d
    ),
    news: [
      {
        id: `news_evt_${Date.now()}`,
        season: next.season,
        round: next.currentRound,
        category: (event.category === 'sponsor' ? 'sponsor' : event.category === 'engineer' ? 'tech' : 'crisis') as NewsArticle['category'],
        headline: choice.newsHeadline,
        summary: choice.outcomeText,
        body: choice.newsBody,
        dateLabel: next.calendar[next.currentRound - 1]?.dateLabel || formatDateBR(),
        read: false,
        isFiction: true,
      },
      ...next.news,
    ].slice(0, 60),
  };

  return next;
}

export function finalizeRaceAndAdvance(state: SaveState, results: RaceCarResult[], poleDriverId?: string): SaveState {
  const roundIdx = Math.max(0, state.currentRound - 1);
  const round = state.calendar[roundIdx];
  const circuit = state.circuits.find((c) => c.id === round?.circuitId) || state.circuits[0];
  const fastest = results.find((r) => r.fastestLap);

  const playerResults = results.filter((r) => r.teamId === state.playerTeamId);
  let next: SaveState = { ...state, activeRace: null };

  // Update calendar
  const calendar = next.calendar.map((cal, i) =>
    i === roundIdx
      ? {
          ...cal,
          completed: true,
          results,
          poleDriverId,
          fastestLapDriverId: fastest?.driverId,
          winnerTeamId: results[0]?.teamId,
        }
      : cal
  );

  // Update drivers stats & results
  const drivers = next.drivers.map((d) => {
    const res = results.find((r) => r.driverId === d.id);
    if (!res) return d;
    const isPole = d.id === poleDriverId;
    const lastEntry: number | 'DNF' = res.status === 'DNF' ? 'DNF' : res.position;
    const moraleDelta = res.status === 'DNF' ? -6 : res.position <= 3 ? 6 : res.position <= 10 ? 2 : -1;
    const relDelta = res.teamId === next.playerTeamId ? (res.position <= 10 ? 2 : -1) : 0;
    return {
      ...d,
      seasonPoints: d.seasonPoints + res.points,
      careerPoints: d.careerPoints + res.points,
      seasonWins: d.seasonWins + (res.position === 1 ? 1 : 0),
      careerWins: d.careerWins + (res.position === 1 ? 1 : 0),
      seasonPodiums: d.seasonPodiums + (res.position <= 3 ? 1 : 0),
      careerPodiums: d.careerPodiums + (res.position <= 3 ? 1 : 0),
      seasonPoles: d.seasonPoles + (isPole ? 1 : 0),
      morale: Math.max(15, Math.min(100, d.morale + moraleDelta)),
      relationshipScore: Math.max(10, Math.min(100, d.relationshipScore + relDelta)),
      lastResults: [lastEntry, ...d.lastResults].slice(0, 6),
    };
  });

  // Update teams points, active upgrades, and AI development
  let completedUpgradesCount = 0;
  const newNews: NewsArticle[] = [];
  const teams = next.teams.map((t) => {
    const tResults = results.filter((r) => r.teamId === t.id);
    const pts = tResults.reduce((s, r) => s + r.points, 0);
    const wins = tResults.filter((r) => r.position === 1).length;
    const pods = tResults.filter((r) => r.position <= 3).length;
    const pole = tResults.some((r) => r.driverId === poleDriverId) ? 1 : 0;

    let car = { ...t.car };
    let unlockedTech = [...t.unlockedTech];
    const activeUpgrades = [];

    for (const u of t.activeUpgrades) {
      const rem = u.remainingRaces - 1;
      if (rem <= 0) {
        unlockedTech.push(u.nodeId);
        if (t.isPlayer) {
          completedUpgradesCount += 1;
          newNews.push({
            id: `news_upd_${Date.now()}_${u.nodeId}`,
            season: next.season,
            round: next.currentRound,
            category: 'tech',
            headline: `Atualização concluída: ${u.name}`,
            summary: `Novo componente instalado e homologado para os dois carros da ${t.name}.`,
            body: `O departamento técnico finalizou o ciclo de produção de ${u.name}, trazendo ganhos mensuráveis de desempenho para a próxima etapa.`,
            dateLabel: round?.dateLabel || formatDateBR(),
            read: false,
            isFiction: true,
          });
        }
        const aeroLeadBonus = t.staff.some((s) => s.role === 'aero_lead') && u.department === 'aero' ? 1 : 0;
        Object.entries(u.effects).forEach(([k, v]) => {
          const key = k as keyof Team['car'];
          if (typeof v === 'number') {
            car[key] = Math.max(40, Math.min(99, car[key] + v + (key === 'aero' ? aeroLeadBonus : 0)));
          }
        });
      } else {
        activeUpgrades.push({ ...u, remainingRaces: rem });
      }
    }

    // Subtle AI car evolution every 3 rounds
    if (!t.isPlayer && next.currentRound % 3 === 0) {
      const keys = Object.keys(car) as (keyof Team['car'])[];
      const pick = keys[Math.floor(Math.random() * keys.length)];
      const growth = t.difficulty === 'Líder' ? 1 : Math.random() > 0.4 ? 1 : 0;
      car[pick] = Math.min(98, car[pick] + growth);
    }

    const repDelta = t.isPlayer ? (wins > 0 ? 4 : pods > 0 ? 2 : pts > 0 ? 1 : -1) : 0;
    const boardDelta = t.isPlayer ? (wins > 0 ? 6 : pods > 0 ? 4 : pts > 0 ? 2 : -3) : 0;

    return {
      ...t,
      car,
      unlockedTech,
      activeUpgrades,
      seasonPoints: t.seasonPoints + pts,
      seasonWins: t.seasonWins + wins,
      seasonPodiums: t.seasonPodiums + pods,
      seasonPoles: t.seasonPoles + pole,
      reputation: Math.max(5, Math.min(100, t.reputation + repDelta)),
      boardConfidence: Math.max(10, Math.min(100, t.boardConfidence + boardDelta)),
    };
  });

  next = { ...next, calendar, drivers, teams };

  // Financial settlements (prize, sponsor, salaries, operations)
  const pt = getPlayerTeam(next);
  const prizeTotal = playerResults.reduce((sum, r) => sum + getPrizeMoneyForPosition(r.position), 0);
  next = addLedgerEntry(next, {
    label: `Premiação FIA — ${circuit.gpName}`,
    category: 'prize',
    amount: prizeTotal,
  });

  // Sponsors
  const updatedSponsors = [];
  for (const sp of next.sponsors) {
    const met = evaluateSponsorObjective(sp, playerResults);
    const total = sp.offer.perRaceBase + (met ? sp.offer.objectiveBonus : 0);
    next = addLedgerEntry(next, {
      label: `Patrocínio ${sp.offer.name}${met ? ' (+bônus meta)' : ''}`,
      category: 'sponsor',
      amount: total,
    });
    const rem = sp.racesRemaining - 1;
    if (rem > 0) {
      updatedSponsors.push({
        ...sp,
        racesRemaining: rem,
        earnedTotal: sp.earnedTotal + total,
        objectivesMet: sp.objectivesMet + (met ? 1 : 0),
      });
    } else {
      newNews.push({
        id: `news_sp_end_${Date.now()}_${sp.offer.id}`,
        season: next.season,
        round: next.currentRound,
        category: 'sponsor',
        headline: `Contrato encerrado com ${sp.offer.name}`,
        summary: `A parceria comercial chegou ao fim após cumprir ${sp.objectivesMet + (met ? 1 : 0)} metas.`,
        body: `Você pode negociar um novo patrocinador na área de Finanças para manter o fluxo de caixa saudável.`,
        dateLabel: round?.dateLabel || formatDateBR(),
        read: false,
        isFiction: true,
      });
    }
  }
  next = { ...next, sponsors: updatedSponsors };

  // Driver salaries
  const playerDrivers = next.drivers.filter((d) => d.contract?.teamId === pt.id);
  const salaryTotal = playerDrivers.reduce((s, d) => {
    const res = playerResults.find((r) => r.driverId === d.id);
    const bonus = res && res.position <= 3 ? d.contract?.bonusPerPodium || 0 : 0;
    return s + (d.contract?.salaryPerRace || 0) + bonus;
  }, 0);
  if (salaryTotal > 0) {
    next = addLedgerEntry(next, {
      label: `Salários & Bônus de Pilotos (${circuit.gpName})`,
      category: 'salary',
      amount: -salaryTotal,
    });
  }

  // Operations
  const ops = getOperationsCost(pt);
  next = addLedgerEntry(next, {
    label: `Operações de Garagem, Viagem & Staff`,
    category: 'operations',
    amount: -ops,
  });

  // Winner news & milestones
  const winner = next.drivers.find((d) => d.id === results[0]?.driverId);
  const winTeam = next.teams.find((t) => t.id === results[0]?.teamId);
  newNews.unshift({
    id: `news_race_${Date.now()}`,
    season: next.season,
    round: next.currentRound,
    category: 'championship',
    headline: `${winner?.name || 'Vencedor'} vence o ${circuit.gpName} pela ${winTeam?.name || ''}`,
    summary: `Simulação da Etapa ${next.currentRound}/${next.calendar.length} concluída em ${circuit.city}.`,
    body: `Pódio composto por ${results
      .slice(0, 3)
      .map((r, i) => `${i + 1}º ${next.drivers.find((d) => d.id === r.driverId)?.name || ''}`)
      .join(', ')}. O campeonato segue em aberto para a próxima etapa.`,
    dateLabel: round?.dateLabel || formatDateBR(),
    read: false,
    isFiction: true,
  });

  const milestones: CareerMilestone[] = [...next.milestones];
  const playerBest = playerResults.length ? Math.min(...playerResults.map((r) => r.position)) : 99;
  if (playerBest === 1 && !milestones.some((m) => m.id === 'ms_first_win')) {
    milestones.unshift({
      id: 'ms_first_win',
      season: next.season,
      round: next.currentRound,
      title: `Vitória histórica no ${circuit.gpName}`,
      detail: `${pt.name} alcançou o lugar mais alto do pódio pela primeira vez na carreira.`,
    });
  } else if (playerBest <= 3 && !milestones.some((m) => m.id === 'ms_first_pod')) {
    milestones.unshift({
      id: 'ms_first_pod',
      season: next.season,
      round: next.currentRound,
      title: `Primeiro pódio da carreira`,
      detail: `P${playerBest} conquistado no ${circuit.gpName}.`,
    });
  }

  // Update objectives progress
  const sortedCons = getSortedConstructors(next);
  const playerPos = sortedCons.findIndex((t) => t.id === next.playerTeamId) + 1;
  const ptUpdated = getPlayerTeam(next);
  const objectives = next.objectives.map((o) => {
    if (o.type === 'constructor_pos') return { ...o, current: playerPos };
    if (o.type === 'points') return { ...o, current: ptUpdated.seasonPoints };
    if (o.type === 'podiums') return { ...o, current: ptUpdated.seasonPodiums };
    if (o.type === 'upgrades') return { ...o, current: o.current + completedUpgradesCount };
    return o;
  });

  // Trigger occasional random paddock event
  let pendingEvent = next.pendingEvent;
  if (!pendingEvent && next.currentRound % 3 === 0 && next.currentRound < next.calendar.length) {
    const candidates = EVENT_POOL.filter((e) => !next.resolvedEventIds.includes(e.id));
    if (candidates.length > 0) {
      pendingEvent = candidates[Math.floor(Math.random() * candidates.length)];
    }
  }

  const nextRound = Math.min(next.calendar.length, next.currentRound + 1);
  const carStatHistory = [
    ...next.carStatHistory,
    { label: `T${String(next.season).slice(2)} R${state.currentRound}`, overall: computeCarOverall(ptUpdated.car), budget: ptUpdated.budget },
  ].slice(-28);

  return {
    ...next,
    currentRound: nextRound,
    objectives,
    pendingEvent,
    milestones: milestones.slice(0, 20),
    carStatHistory,
    news: [...newNews, ...next.news].slice(0, 60),
    lastSeasonNotification:
      next.calendar.every((c) => c.completed)
        ? `Temporada ${next.season} concluída! Acesse o Histórico ou o Quartel-General para iniciar ${next.season + 1}.`
        : undefined,
  };
}

export function startNextSeason(state: SaveState): SaveState {
  const sortedCons = getSortedConstructors(state);
  const sortedDrv = getSortedDrivers(state);
  const champTeam = sortedCons[0];
  const champDrv = sortedDrv[0];
  const playerPos = sortedCons.findIndex((t) => t.id === state.playerTeamId) + 1;
  const pt = getPlayerTeam(state);

  const archive: SeasonArchive = {
    season: state.season,
    championDriverId: champDrv.id,
    championDriverName: champDrv.name,
    championTeamId: champTeam.id,
    championTeamName: champTeam.name,
    playerConstructorPos: playerPos,
    playerPoints: pt.seasonPoints,
    playerWins: pt.seasonWins,
    playerPodiums: pt.seasonPodiums,
    top3Constructors: sortedCons.slice(0, 3).map((t) => ({
      teamId: t.id,
      name: t.name,
      points: t.seasonPoints,
      color: t.livery.primaryColor,
    })),
    top3Drivers: sortedDrv.slice(0, 3).map((d) => ({
      driverId: d.id,
      name: d.name,
      teamShort: state.teams.find((t) => t.id === d.contract?.teamId)?.shortName || 'LIV',
      points: d.seasonPoints,
    })),
    financeSummary: state.seasonFinance,
  };

  // Reward completed objectives
  let nextBudgetBonus = Math.max(4000000, (13 - playerPos) * 1850000);
  state.objectives.forEach((o) => {
    const met = o.type === 'constructor_pos' ? o.current <= o.target : o.current >= o.target;
    if (met) nextBudgetBonus += o.reward;
  });

  const newSeason = state.season + 1;
  const drivers = state.drivers.map((d) => {
    const nextAge = d.age + 1;
    let delta = 0;
    if (nextAge <= 24 && d.stats.overall < d.stats.potential) delta = 2;
    else if (nextAge <= 28 && d.stats.overall < d.stats.potential) delta = 1;
    else if (nextAge >= 35) delta = -1;
    const clamp = (v: number) => Math.max(40, Math.min(99, v + delta));

    const contract = d.contract
      ? d.contract.yearsRemaining <= 1 && d.contract.teamId === state.playerTeamId
        ? null
        : { ...d.contract, yearsRemaining: Math.max(1, d.contract.yearsRemaining - 1) }
      : null;

    return {
      ...d,
      age: nextAge,
      stats: {
        ...d.stats,
        overall: clamp(d.stats.overall),
        qualifying: clamp(d.stats.qualifying),
        racePace: clamp(d.stats.racePace),
        consistency: clamp(d.stats.consistency),
        experience: Math.min(99, d.stats.experience + 3),
      },
      careerTitles: d.careerTitles + (d.id === champDrv.id ? 1 : 0),
      contract,
      seasonPoints: 0,
      seasonWins: 0,
      seasonPodiums: 0,
      seasonPoles: 0,
      lastResults: [],
    };
  });

  const teams = state.teams.map((t) => {
    const dIds = drivers.filter((d) => d.contract?.teamId === t.id).map((d) => d.id);
    return {
      ...t,
      budget: t.id === state.playerTeamId ? t.budget + nextBudgetBonus : t.budget + 6000000,
      historyTitles: t.historyTitles + (t.id === champTeam.id ? 1 : 0),
      seasonPoints: 0,
      seasonWins: 0,
      seasonPodiums: 0,
      seasonPoles: 0,
      driverIds: [dIds[0] ?? null, dIds[1] ?? null] as [string | null, string | null],
    };
  });

  const calendar = buildCalendar(state.circuits).map((c) => ({
    ...c,
    dateLabel: c.dateLabel.replace(String(state.season), String(newSeason)),
  }));

  const news: NewsArticle = {
    id: `news_newseason_${newSeason}`,
    season: newSeason,
    round: 1,
    category: 'championship',
    headline: `Temporada ${newSeason} começa! ${champTeam.name} defende o título`,
    summary: `Bônus anual de ${formatMoney(nextBudgetBonus, state.currency)} depositado na conta da ${pt.name}.`,
    body: `Após um campeonato intenso conquistado por ${champDrv.name}, o grid se renova para mais 24 etapas emocionantes.`,
    dateLabel: calendar[0].dateLabel,
    read: false,
    isFiction: true,
  };

  return {
    ...state,
    season: newSeason,
    currentRound: 1,
    teams,
    drivers,
    calendar,
    history: [archive, ...state.history],
    objectives: buildObjectivesForTeam(teams.find((t) => t.id === state.playerTeamId)!, newSeason),
    seasonFinance: {
      season: newSeason,
      incomeSponsor: 0,
      incomePrize: 0,
      incomeEvents: 0,
      expenseSalaries: 0,
      expenseRd: 0,
      expenseFacilities: 0,
      expenseOperations: 0,
      net: 0,
    },
    resolvedEventIds: [],
    pendingEvent: null,
    activeRace: null,
    lastSeasonNotification: undefined,
    news: [news, ...state.news].slice(0, 60),
  };
}
