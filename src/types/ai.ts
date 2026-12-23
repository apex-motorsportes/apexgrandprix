import { NavSection, TeamLivery, TireCompound } from './game';

export type AISpecialistRole =
  | 'engenheiro_corrida'
  | 'diretor_tecnico'
  | 'diretor_esportivo'
  | 'chefe_equipe'
  | 'analista_desempenho';

export type AIPriority = 'critico' | 'importante' | 'oportunidade' | 'informativo';

export interface AIRecommendation {
  id: string;
  role: AISpecialistRole;
  priority: AIPriority;
  title: string;
  summary: string;
  reasoning: string;
  suggestedAction: string;
  targetSection?: NavSection;
  createdAt: string;
  round: number;
  season: number;
  status: 'pendente' | 'aceita' | 'recusada';
}

export type RaceAdviceAction =
  | 'none'
  | 'pit_soft'
  | 'pit_medium'
  | 'pit_hard'
  | 'pit_inter'
  | 'pit_wet'
  | 'pace_conserve'
  | 'pace_balanced'
  | 'pace_attack'
  | 'ers_harvest'
  | 'ers_deploy';

export interface AIRaceRecommendation {
  id: string;
  driverId: string;
  driverCode: string;
  lap: number;
  priority: AIPriority;
  headline: string;
  message: string;
  reasoning: string;
  actionType: RaceAdviceAction;
  actionLabel: string;
  confidence: number;
  source: 'ia' | 'telemetria';
}

export interface AILiveryConcept {
  conceptName: string;
  rationale: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  gradientColor: string;
  useGradient: boolean;
  pattern: TeamLivery['pattern'];
  finish: TeamLivery['finish'];
  frontWingStyle: TeamLivery['frontWingStyle'];
  rearWingStyle: TeamLivery['rearWingStyle'];
  numberPlacement: TeamLivery['numberPlacement'];
  sponsorPanelText: string;
}

export interface AIMeetingResponse {
  participant: string;
  roleTitle: string;
  opening: string;
  question: string;
  options: { id: string; label: string; hint: string }[];
}

export interface AIMeetingOutcome {
  response: string;
  headline: string;
  moraleDelta: number;
  boardDelta: number;
  reputationDelta: number;
  fanbaseDelta: number;
}

export const SPECIALIST_META: Record<
  AISpecialistRole,
  { name: string; title: string; short: string; focus: string; color: string }
> = {
  engenheiro_corrida: {
    name: 'Engenheiro de Corrida',
    title: 'Estratégia & Pista',
    short: 'ENG',
    focus: 'Boxes, compostos, clima, undercut/overcut e janelas de parada.',
    color: '#E11D2E',
  },
  diretor_tecnico: {
    name: 'Diretor Técnico',
    title: 'Chassi & Aerodinâmica',
    short: 'TEC',
    focus: 'Pontos fracos do carro, prioridades de P&D, acerto e comparação com rivais.',
    color: '#38BDF8',
  },
  diretor_esportivo: {
    name: 'Diretor Esportivo',
    title: 'Pilotos & Mercado',
    short: 'ESP',
    focus: 'Contratações, renovações, desempenho da dupla e metas esportivas.',
    color: '#F59E0B',
  },
  chefe_equipe: {
    name: 'Conselheiro Executivo',
    title: 'Gestão & Finanças',
    short: 'EXE',
    focus: 'Caixa, patrocínios, confiança da diretoria e prioridades da temporada.',
    color: '#10B981',
  },
  analista_desempenho: {
    name: 'Analista de Dados',
    title: 'Telemetria & Setores',
    short: 'DAT',
    focus: 'Ritmo de volta, setores da pista, consistência e relatórios pós-sessão.',
    color: '#A78BFA',
  },
};

export const COMPOUND_FROM_ACTION: Partial<Record<RaceAdviceAction, TireCompound>> = {
  pit_soft: 'soft',
  pit_medium: 'medium',
  pit_hard: 'hard',
  pit_inter: 'inter',
  pit_wet: 'wet',
};
