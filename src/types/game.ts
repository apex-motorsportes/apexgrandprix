export type AppMode = 'TITLE' | 'CAREER_SELECT' | 'CREATION' | 'GAME';

export type NavSection =
  | 'headquarters'
  | 'team'
  | 'drivers'
  | 'studio_3d'
  | 'driver_studio'
  | 'development'
  | 'finance'
  | 'calendar'
  | 'race'
  | 'media'
  | 'intel_center'
  | 'circuits'
  | 'standings'
  | 'news'
  | 'history';

export type CurrencyCode = 'BRL' | 'USD';

export type LiveryPattern =
  | 'stripes'
  | 'chevron'
  | 'split'
  | 'wedge'
  | 'wings'
  | 'minimal'
  | 'gradient_flow';

export type LiveryFinish = 'gloss' | 'matte' | 'metallic' | 'satin';
export type WingStyle = 'classic' | 'contrast' | 'accent_tips';
export type RearWingStyle = 'dark_carbon' | 'primary_solid' | 'accent_band';
export type NumberPlacement = 'nose_and_fin' | 'side_large' | 'minimal_nose';

export type LogoEmblem = 'apex' | 'shield' | 'bolt' | 'wing' | 'crest' | 'hexagon';
export type TeamPhilosophy = 'aero' | 'power' | 'youth' | 'consistency';
export type AIPersonality = 'aggressive' | 'balanced' | 'conservative' | 'developer';

export interface DataVerification {
  isReal: boolean;
  source: string;
  verifiedAt: string; // DD/MM/AAAA
  confidence: 'alta' | 'media' | 'ficcional';
  note?: string;
}

export interface TeamLivery {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  gradientColor: string;
  useGradient: boolean;
  pattern: LiveryPattern;
  finish: LiveryFinish;
  frontWingStyle: WingStyle;
  rearWingStyle: RearWingStyle;
  numberPlacement: NumberPlacement;
  sponsorPanelText: string;
}

export interface SavedLiveryPreset {
  id: string;
  name: string;
  livery: TeamLivery;
  createdAt: string;
}

export interface CarStats {
  topSpeed: number; // 0-100
  aero: number;
  lowSpeedCornering: number;
  highSpeedCornering: number;
  acceleration: number;
  braking: number;
  reliability: number;
  energyEfficiency: number;
  tireWearControl: number;
}

export type DepartmentId =
  | 'aero'
  | 'powertrain'
  | 'chassis'
  | 'suspension'
  | 'vehicle_dynamics'
  | 'reliability'
  | 'strategy'
  | 'rd';

export interface TechNode {
  id: string;
  department: DepartmentId;
  tier: 1 | 2 | 3;
  name: string;
  description: string;
  cost: number; // base USD
  durationRaces: number;
  requires?: string[];
  effects: Partial<CarStats>;
  tradeoffNote?: string;
}

export interface ActiveUpgrade {
  nodeId: string;
  department: DepartmentId;
  name: string;
  remainingRaces: number;
  totalRaces: number;
  cost: number;
  effects: Partial<CarStats>;
}

export interface Facilities {
  factory: number;
  windTunnel: number;
  simulator: number;
  pitCrew: number;
  medical: number;
}

export interface StaffMember {
  id: string;
  role: 'chief_engineer' | 'aero_lead' | 'race_strategist' | 'pit_chief';
  name: string;
  nationality: string;
  rating: number;
  salary: number;
  bonusDesc: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  country: string;
  baseCity: string;
  powerUnit: string;
  principalName: string;
  logo: LogoEmblem;
  livery: TeamLivery;
  philosophy: TeamPhilosophy;
  aiPersonality: AIPersonality;
  difficulty: 'Líder' | 'Intermediária' | 'Desafiadora';
  isPlayer: boolean;
  verification: DataVerification;
  reputation: number;
  fanbase: number;
  budget: number;
  car: CarStats;
  facilities: Facilities;
  staff: StaffMember[];
  unlockedTech: string[];
  activeUpgrades: ActiveUpgrade[];
  seasonPoints: number;
  seasonWins: number;
  seasonPodiums: number;
  seasonPoles: number;
  historyTitles: number;
  historySummary: string;
  driverIds: [string | null, string | null];
  boardConfidence: number;
}

export type DriverPersonality = 'aggressive' | 'calculating' | 'consistent' | 'charismatic' | 'hotheaded';
export type DrivingStyle = 'Freio Tardio' | 'Suave em Pneus' | 'Agressivo em Curvas' | 'Especialista em Chuva' | 'Ritmo Constante';

export interface DriverVisuals {
  skinTone: string;
  hairColor: string;
  helmetPrimary: string;
  helmetSecondary: string;
  helmetVisor: string;
  suitPrimary: string;
  suitAccent: string;
}

export interface DriverStats {
  overall: number;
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
}

export interface DriverContract {
  teamId: string;
  salaryPerRace: number;
  yearsRemaining: number;
  buyoutFee: number;
  bonusPerPodium: number;
  role: 'Primeiro Piloto' | 'Segundo Piloto' | 'Igualitário';
}

export interface Driver {
  id: string;
  name: string;
  code: string;
  nationality: string;
  birthDate: string; // DD/MM/AAAA
  age: number;
  number: number;
  personality: DriverPersonality;
  drivingStyle: DrivingStyle;
  biography: string;
  verification: DataVerification;
  visuals: DriverVisuals;
  popularity: number;
  marketValue: number;
  morale: number;
  fatigue: number;
  relationshipScore: number; // 0-100 relationship with team principal
  stats: DriverStats;
  contract: DriverContract | null;
  seasonPoints: number;
  seasonWins: number;
  seasonPodiums: number;
  seasonPoles: number;
  careerWins: number;
  careerPodiums: number;
  careerTitles: number;
  careerPoints: number;
  lastResults: (number | 'DNF')[];
}

export type WeatherCondition = 'dry' | 'cloudy' | 'damp' | 'rain';
export type TireCompound = 'soft' | 'medium' | 'hard' | 'inter' | 'wet';
export type PaceMode = 'conserve' | 'balanced' | 'push' | 'attack';
export type EnergyMode = 'harvest' | 'balanced' | 'deploy';

export interface TrackPoint {
  x: number;
  y: number;
  z?: number; // Optional real-world relative elevation (meters scaled)
}

export interface Circuit {
  id: string;
  name: string;
  gpName: string;
  country: string;
  city: string;
  laps: number; // Official real-world lap count
  simLaps: number; // Streamlined interactive broadcast laps (~22-28)
  lengthKm: number;
  corners: number;
  isSprint: boolean;
  dateLabel: string; // DD/MM/AAAA
  surfaceNote: string;
  historyContext: string;
  verification: DataVerification;
  baseLapTimeSec: number;
  pitLossSec: number;
  characteristics: {
    straightWeight: number;
    aeroWeight: number;
    lowCornerWeight: number;
    highCornerWeight: number;
    brakingWeight: number;
    tireWearFactor: number;
    rainChance: number;
    overtakeDifficulty: number;
  };
  points: TrackPoint[];
  pitIndexStart: number;
  pitIndexEnd: number;
}

export interface SponsorOffer {
  id: string;
  name: string;
  sector: string;
  tier: 'title' | 'major' | 'partner';
  accentColor: string;
  perRaceBase: number;
  signingBonus: number;
  objectiveLabel: string;
  objectiveType: 'top_10' | 'top_6' | 'podium' | 'win' | 'points_finish_both';
  objectiveBonus: number;
  durationRaces: number;
  minReputation: number;
}

export interface ActiveSponsor {
  offer: SponsorOffer;
  racesRemaining: number;
  earnedTotal: number;
  objectivesMet: number;
}

export interface FinancialEntry {
  id: string;
  round: number;
  season: number;
  dateLabel: string;
  label: string;
  category: 'sponsor' | 'prize' | 'salary' | 'rd' | 'facility' | 'contract' | 'operations' | 'event';
  amount: number;
}

export interface SeasonFinanceSummary {
  season: number;
  incomeSponsor: number;
  incomePrize: number;
  incomeEvents: number;
  expenseSalaries: number;
  expenseRd: number;
  expenseFacilities: number;
  expenseOperations: number;
  net: number;
}

export type NewsCategory = 'championship' | 'transfer' | 'tech' | 'sponsor' | 'crisis' | 'interview' | 'record';

export interface NewsArticle {
  id: string;
  season: number;
  round: number;
  category: NewsCategory;
  headline: string;
  summary: string;
  body: string;
  dateLabel: string;
  read: boolean;
  isFiction?: boolean;
}

export interface InterviewRecord {
  id: string;
  season: number;
  round: number;
  stage: 'pre_race' | 'post_race' | 'media_center';
  outlet: string;
  reporter: string;
  question: string;
  answer: string;
  reaction: string;
  headline: string;
  reputationDelta: number;
  moraleDelta: number;
  boardDelta: number;
  fanbaseDelta: number;
  dateLabel: string;
}

export interface EventChoice {
  id: string;
  label: string;
  hint: string;
  budgetDelta?: number;
  reputationDelta?: number;
  boardDelta?: number;
  moraleDelta?: number;
  fanbaseDelta?: number;
  carBoost?: Partial<CarStats>;
  newsHeadline: string;
  newsBody: string;
  outcomeText: string;
}

export interface GameEvent {
  id: string;
  category: 'sponsor' | 'driver' | 'engineer' | 'board' | 'regulation' | 'finance' | 'rivalry';
  title: string;
  description: string;
  choices: EventChoice[];
}

export interface SeasonObjective {
  id: string;
  label: string;
  target: number;
  current: number;
  reward: number;
  type: 'constructor_pos' | 'points' | 'podiums' | 'upgrades';
}

export interface RaceCarResult {
  driverId: string;
  teamId: string;
  position: number;
  gridPosition: number;
  status: 'FINISHED' | 'DNF';
  dnfReason?: string;
  totalTimeSec: number;
  gapToLeaderSec: number;
  pitStops: number;
  bestLapSec: number;
  points: number;
  fastestLap: boolean;
}

export interface CalendarRound {
  round: number;
  circuitId: string;
  dateLabel: string; // DD/MM/AAAA
  weatherForecast: WeatherCondition;
  completed: boolean;
  results?: RaceCarResult[];
  poleDriverId?: string;
  fastestLapDriverId?: string;
  winnerTeamId?: string;
}

export interface CarSetup {
  frontWing: number; // 1-10
  rearWing: number; // 1-10
  suspension: number; // 1-10
  gearRatio: number; // 1-10
  cooling: number; // 1-10
}

export interface DriverStrategyPlan {
  driverId: string;
  startingCompound: TireCompound;
  plannedPitLap: number;
  nextCompound: TireCompound;
  paceMode: PaceMode;
  energyMode: EnergyMode;
  pitRequested: boolean;
  requestedCompound: TireCompound;
  autoWeatherPit: boolean;
}

export interface LiveCarState {
  driverId: string;
  teamId: string;
  driverName: string;
  driverCode: string;
  teamShort: string;
  primaryColor: string;
  secondaryColor: string;
  number: number;
  isPlayer: boolean;
  position: number;
  gridPosition: number;
  lap: number;
  lapProgress: number;
  totalDistance: number;
  compound: TireCompound;
  tireHealth: number;
  tireTemp: number;
  fuel: number;
  ers: number;
  pitStops: number;
  inPit: boolean;
  pitTimerSec: number;
  pitRequested: boolean;
  nextCompound: TireCompound;
  paceMode: PaceMode;
  energyMode: EnergyMode;
  status: 'RACING' | 'DNF';
  dnfReason?: string;
  bestLapSec: number;
  lastLapSec: number;
  currentLapElapsed: number;
  gapToLeaderSec: number;
  intervalSec: number;
  speedKmh: number;
  activeAero: 'RETA' | 'CURVA';
  overtakeMode: boolean; // 2026 Manual Override / Overtake Mode
  overtakeFlash: number;
  lastPitLap: number;
  plannedPitLap: number;
  basePace: number;
}

export interface RadioMessage {
  id: string;
  lap: number;
  driverCode: string;
  driverId: string;
  channel: 'driver' | 'engineer' | 'strategy' | 'technical' | 'principal';
  senderLabel: string;
  text: string;
  tone: 'info' | 'warn' | 'critical' | 'positive';
  timestamp: string;
}

export type RaceCameraMode = 'overview' | 'team' | 'leaders' | 'onboard';

export interface QualiEntry {
  driverId: string;
  teamId: string;
  q1Time?: number;
  q2Time?: number;
  q3Time?: number;
  eliminatedIn?: 'Q1' | 'Q2';
  bestTime: number;
  compound: TireCompound;
  released: boolean;
}

export interface RaceSessionState {
  round: number;
  circuitId: string;
  seed: number;
  phase: 'briefing' | 'practice' | 'qualifying' | 'strategy' | 'live' | 'post_race';
  practiceCompleted: boolean;
  setup: Record<string, CarSetup>;
  setupConfidence: Record<string, number>; // 0-100
  practiceFeedback: Record<string, string>;
  qualiStage: 'Q1' | 'Q2' | 'Q3' | 'DONE';
  qualifyingResults: QualiEntry[];
  weather: WeatherCondition;
  trackTempC: number;
  rainIntensity: number;
  weatherTarget: WeatherCondition;
  safetyCarLaps: number;
  currentLap: number;
  totalLaps: number;
  elapsedSec: number;
  speedMultiplier: 1 | 2 | 4;
  paused: boolean;
  cameraMode: RaceCameraMode;
  cars: LiveCarState[];
  radioLog: RadioMessage[];
  eventsLog: { id: string; lap: number; text: string; type: 'pit' | 'overtake' | 'weather' | 'incident' | 'safety_car' | 'fastest' }[];
  selectedDriverId: string | null;
  positionHistory: Record<string, number[]>;
  finalResults?: RaceCarResult[];
  lastProcessedLap: number;
  nextWeatherShiftLap: number;
}

export interface SeasonArchive {
  season: number;
  championDriverId: string;
  championDriverName: string;
  championTeamId: string;
  championTeamName: string;
  playerConstructorPos: number;
  playerPoints: number;
  playerWins: number;
  playerPodiums: number;
  top3Constructors: { teamId: string; name: string; points: number; color: string }[];
  top3Drivers: { driverId: string; name: string; teamShort: string; points: number }[];
  financeSummary: SeasonFinanceSummary;
}

export interface GameRegulations {
  name: string;
  description: string;
  pointsScale: number[];
  fastestLapPoint: boolean;
  budgetCapNote: string;
  activeAeroEnabled: boolean;
  hybridSplit: string;
  qualiFormatNote: string;
}

export interface CareerMilestone {
  id: string;
  season: number;
  round: number;
  title: string;
  detail: string;
}

export interface CareerSlotMeta {
  slotId: string;
  teamName: string;
  teamShort: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logo: LogoEmblem;
  season: number;
  round: number;
  totalRounds: number;
  budget: number;
  savedAt: string;
  isRealTeam: boolean;
}

export interface SaveState {
  version: number;
  slotId: string;
  savedAt: string;
  season: number;
  currentRound: number;
  playerTeamId: string;
  currency: CurrencyCode;
  teams: Team[];
  drivers: Driver[];
  circuits: Circuit[];
  calendar: CalendarRound[];
  sponsors: ActiveSponsor[];
  availableSponsors: SponsorOffer[];
  ledger: FinancialEntry[];
  seasonFinance: SeasonFinanceSummary;
  news: NewsArticle[];
  interviews: InterviewRecord[];
  pendingEvent: GameEvent | null;
  resolvedEventIds: string[];
  rememberedDecisions: string[];
  objectives: SeasonObjective[];
  history: SeasonArchive[];
  milestones: CareerMilestone[];
  regulations: GameRegulations;
  savedLiveries: SavedLiveryPreset[];
  carStatHistory: { label: string; overall: number; budget: number }[];
  activeRace: RaceSessionState | null;
  settings: {
    soundEnabled: boolean;
    autoSave: boolean;
    currency: CurrencyCode;
  };
  aiHistory?: {
    id: string;
    role: string;
    priority: 'critico' | 'importante' | 'oportunidade' | 'informativo';
    title: string;
    summary: string;
    reasoning: string;
    suggestedAction: string;
    targetSection?: NavSection;
    createdAt: string;
    round: number;
    season: number;
    status: 'pendente' | 'aceita' | 'recusada';
  }[];
  lastSeasonNotification?: string;
}
