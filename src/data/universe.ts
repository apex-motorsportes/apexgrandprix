import {
  Circuit,
  Driver,
  GameEvent,
  LogoEmblem,
  LiveryPattern,
  LiveryFinish,
  SponsorOffer,
  StaffMember,
  Team,
  TeamPhilosophy,
  TechNode,
  TrackPoint,
} from '../types/game';

export const ASSETS = {
  heroGarage: '/src/assets/images/apex_hero_garage_1797982045307.jpg',
  pitWall: '/src/assets/images/apex_pit_wall_1797982045803.jpg',
  windTunnel: '/src/assets/images/apex_wind_tunnel_1797982046365.jpg',
  trackAerial: '/src/assets/images/apex_track_aerial_1797982046657.jpg',
};

export const VERIFIED_DATE = '22/12/2026';
export const POINTS_SCALE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export const COUNTRIES = [
  'Brasil', 'Itália', 'Reino Unido', 'Alemanha', 'França', 'Espanha', 'Japão',
  'Mônaco', 'Holanda', 'Austrália', 'Estados Unidos', 'Suíça', 'Finlândia',
  'Canadá', 'Argentina', 'Portugal', 'México', 'Nova Zelândia',
];

export const LIVERY_COLORS = [
  { name: 'Vermelho Competição', hex: '#E11D2E' },
  { name: 'Carbono Profundo', hex: '#16191F' },
  { name: 'Branco Titânio', hex: '#F3F4F6' },
  { name: 'Grafite Fosco', hex: '#374151' },
  { name: 'Prata Aero', hex: '#9CA3AF' },
  { name: 'Azul Corsa', hex: '#1D4ED8' },
  { name: 'Verde Esmeralda', hex: '#0F5132' },
  { name: 'Papaya Solar', hex: '#EA580C' },
  { name: 'Ciano Turquesa', hex: '#0891B2' },
  { name: 'Ouro Velho', hex: '#B4882E' },
  { name: 'Vinho Scuderia', hex: '#7F1D1D' },
  { name: 'Azul Meia-Noite', hex: '#1E293B' },
  { name: 'Rosa Elétrico', hex: '#DB2777' },
  { name: 'Âmbar Metálico', hex: '#D97706' },
];

export const LIVERY_PATTERNS: { id: LiveryPattern; label: string; desc: string }[] = [
  { id: 'gradient_flow', label: 'Degradê Fluido', desc: 'Transição aerodinâmica do bico à traseira' },
  { id: 'chevron', label: 'Seta Apex', desc: 'Corte em V agressivo nos sidepods' },
  { id: 'stripes', label: 'Faixas Racing', desc: 'Faixas longitudinais clássicas' },
  { id: 'split', label: 'Bicolor', desc: 'Divisão contrastante chassi e cobertura' },
  { id: 'wedge', label: 'Cunha GT', desc: 'Bloco diagonal de alta velocidade' },
  { id: 'wings', label: 'Asas Laterais', desc: 'Acentos limpos nas bordas externas' },
  { id: 'minimal', label: 'Minimalista', desc: 'Carbono exposto e linhas finas' },
];

export const LIVERY_FINISHES: { id: LiveryFinish; label: string }[] = [
  { id: 'gloss', label: 'Brilhante' },
  { id: 'matte', label: 'Fosco' },
  { id: 'metallic', label: 'Metálico' },
  { id: 'satin', label: 'Acetinado' },
];

export const LOGO_EMBLEMS: { id: LogoEmblem; label: string }[] = [
  { id: 'apex', label: 'Ápice' },
  { id: 'shield', label: 'Escudo' },
  { id: 'bolt', label: 'Pulso' },
  { id: 'wing', label: 'Asa' },
  { id: 'crest', label: 'Brasão' },
  { id: 'hexagon', label: 'Hex' },
];

export const TEAM_PHILOSOPHIES: {
  id: TeamPhilosophy;
  label: string;
  desc: string;
  bonusText: string;
  carBonus: Partial<Team['car']>;
}[] = [
  {
    id: 'aero',
    label: 'Excelência Aerodinâmica',
    desc: 'Prioridade em downforce e eficiência no Modo Curva / Modo Reta da era 2026.',
    bonusText: '+4 Aero · +3 Curvas Rápidas · +2 Curvas Lentas',
    carBonus: { aero: 4, highSpeedCornering: 3, lowSpeedCornering: 2 },
  },
  {
    id: 'power',
    label: 'Potência Híbrida',
    desc: 'Foco na entrega 50/50 ICE + elétrica, retomada e velocidade final.',
    bonusText: '+5 Vel. Máxima · +3 Aceleração · +2 Efic. Energética',
    carBonus: { topSpeed: 5, acceleration: 3, energyEfficiency: 2 },
  },
  {
    id: 'consistency',
    label: 'Engenharia de Resistência',
    desc: 'Confiabilidade mecânica sólida e controle térmico exemplar dos pneus.',
    bonusText: '+5 Confiabilidade · +4 Controle Pneus · +2 Frenagem',
    carBonus: { reliability: 5, tireWearControl: 4, braking: 2 },
  },
  {
    id: 'youth',
    label: 'Academia de Talentos',
    desc: 'Capital extra inicial, simulador avançado e apelo comercial maior.',
    bonusText: '+$4M Orçamento · +8 Reputação · Simulador Nível 3',
    carBonus: { acceleration: 2, braking: 2 },
  },
];

function buildLoop(control: [number, number][], samplesPerSeg = 6): TrackPoint[] {
  const n = control.length;
  const pts: TrackPoint[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = control[(i - 1 + n) % n];
    const p1 = control[i];
    const p2 = control[(i + 1) % n];
    const p3 = control[(i + 2) % n];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      pts.push({ x, y });
    }
  }
  return pts;
}

function defaultLivery(
  primaryColor: string,
  secondaryColor: string,
  accentColor: string,
  pattern: LiveryPattern,
  sponsorPanelText: string,
  finish: LiveryFinish = 'gloss'
): Team['livery'] {
  return {
    primaryColor,
    secondaryColor,
    accentColor,
    gradientColor: secondaryColor,
    useGradient: pattern === 'gradient_flow',
    pattern,
    finish,
    frontWingStyle: 'accent_tips',
    rearWingStyle: 'dark_carbon',
    numberPlacement: 'nose_and_fin',
    sponsorPanelText,
  };
}

// VERIFIED 2026 FORMULA 1 CALENDAR (24 ROUNDS)
export const INITIAL_CIRCUITS: Circuit[] = [
  {
    id: 'melbourne', name: 'Albert Park Circuit', gpName: 'GP da Austrália', country: 'Austrália', city: 'Melbourne',
    laps: 58, simLaps: 22, lengthKm: 5.278, corners: 14, isSprint: false, dateLabel: '08/03/2026',
    surfaceNote: 'Semi-urbano liso, aderência evolui muito ao longo do fim de semana.',
    historyContext: 'Abertura clássica da temporada ao redor do lago de Albert Park.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 79.8, pitLossSec: 20.6,
    characteristics: { straightWeight: 0.28, aeroWeight: 0.22, lowCornerWeight: 0.14, highCornerWeight: 0.22, brakingWeight: 0.14, tireWearFactor: 0.96, rainChance: 0.22, overtakeDifficulty: 0.42 },
    points: buildLoop([[200, 460], [640, 460], [830, 410], [860, 260], [740, 140], [500, 130], [320, 160], [180, 210], [115, 330], [145, 425]]),
    pitIndexStart: 50, pitIndexEnd: 8,
  },
  {
    id: 'shanghai', name: 'Shanghai International Circuit', gpName: 'GP da China', country: 'China', city: 'Xangai',
    laps: 56, simLaps: 22, lengthKm: 5.451, corners: 16, isSprint: true, dateLabel: '15/03/2026',
    surfaceNote: 'Exige muito dos pneus dianteiros nas longas curvas em espiral.',
    historyContext: 'Reta traseira extensa ideal para o Modo Reta e ultrapassagens na freada.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 92.4, pitLossSec: 22.8,
    characteristics: { straightWeight: 0.3, aeroWeight: 0.22, lowCornerWeight: 0.2, highCornerWeight: 0.14, brakingWeight: 0.14, tireWearFactor: 1.24, rainChance: 0.26, overtakeDifficulty: 0.28 },
    points: buildLoop([[180, 470], [560, 470], [720, 430], [740, 320], [540, 280], [490, 180], [680, 130], [860, 180], [830, 350], [300, 140], [140, 220], [130, 380]]),
    pitIndexStart: 60, pitIndexEnd: 8,
  },
  {
    id: 'suzuka', name: 'Suzuka International Racing Course', gpName: 'GP do Japão', country: 'Japão', city: 'Suzuka',
    laps: 53, simLaps: 22, lengthKm: 5.807, corners: 18, isSprint: false, dateLabel: '29/03/2026',
    surfaceNote: 'Asfalto abrasivo com curvas em S rápidas que castigam a aerodinâmica.',
    historyContext: 'Único traçado em formato de 8 do campeonato mundial.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 89.2, pitLossSec: 22.4,
    characteristics: { straightWeight: 0.16, aeroWeight: 0.34, lowCornerWeight: 0.1, highCornerWeight: 0.28, brakingWeight: 0.12, tireWearFactor: 1.28, rainChance: 0.3, overtakeDifficulty: 0.56 },
    points: buildLoop([[190, 470], [560, 470], [760, 420], [870, 300], [790, 180], [660, 240], [540, 130], [400, 140], [310, 260], [210, 220], [120, 320]]),
    pitIndexStart: 56, pitIndexEnd: 7,
  },
  {
    id: 'bahrain', name: 'Bahrain International Circuit', gpName: 'GP do Bahrein', country: 'Bahrein', city: 'Sakhir',
    laps: 57, simLaps: 22, lengthKm: 5.412, corners: 15, isSprint: false, dateLabel: '12/04/2026',
    surfaceNote: 'Superfície extremamente abrasiva sob temperatura noturna variável.',
    historyContext: 'Pista exigente em tração e frenagem, palco clássico de testes.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 90.6, pitLossSec: 23.0,
    characteristics: { straightWeight: 0.28, aeroWeight: 0.16, lowCornerWeight: 0.22, highCornerWeight: 0.12, brakingWeight: 0.22, tireWearFactor: 1.32, rainChance: 0.03, overtakeDifficulty: 0.26 },
    points: buildLoop([[180, 460], [680, 460], [860, 360], [820, 210], [640, 150], [500, 260], [390, 140], [190, 150], [115, 290], [140, 405]]),
    pitIndexStart: 50, pitIndexEnd: 7,
  },
  {
    id: 'jeddah', name: 'Jeddah Corniche Circuit', gpName: 'GP da Arábia Saudita', country: 'Arábia Saudita', city: 'Jedá',
    laps: 50, simLaps: 20, lengthKm: 6.174, corners: 27, isSprint: false, dateLabel: '19/04/2026',
    surfaceNote: 'Circuito de rua mais rápido do mundo com muros próximos.',
    historyContext: 'Corrida noturna de altíssima velocidade à beira do Mar Vermelho.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 88.1, pitLossSec: 21.5,
    characteristics: { straightWeight: 0.36, aeroWeight: 0.2, lowCornerWeight: 0.08, highCornerWeight: 0.26, brakingWeight: 0.1, tireWearFactor: 0.88, rainChance: 0.04, overtakeDifficulty: 0.35 },
    points: buildLoop([[140, 440], [640, 460], [860, 420], [880, 280], [740, 230], [590, 210], [440, 150], [280, 140], [150, 190], [110, 310]]),
    pitIndexStart: 50, pitIndexEnd: 7,
  },
  {
    id: 'miami', name: 'Miami International Autodrome', gpName: 'GP de Miami', country: 'Estados Unidos', city: 'Miami',
    laps: 57, simLaps: 22, lengthKm: 5.412, corners: 19, isSprint: true, dateLabel: '03/05/2026',
    surfaceNote: 'Alta temperatura de pista e forte contraste entre retas e chicane lenta.',
    historyContext: 'Evento Sprint urbano ao redor do estádio de Miami Gardens.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 89.0, pitLossSec: 21.2,
    characteristics: { straightWeight: 0.3, aeroWeight: 0.18, lowCornerWeight: 0.22, highCornerWeight: 0.14, brakingWeight: 0.16, tireWearFactor: 1.08, rainChance: 0.24, overtakeDifficulty: 0.34 },
    points: buildLoop([[200, 450], [700, 450], [860, 380], [820, 240], [660, 180], [500, 150], [370, 240], [250, 160], [130, 250], [140, 380]]),
    pitIndexStart: 50, pitIndexEnd: 7,
  },
  {
    id: 'montreal', name: 'Circuit Gilles Villeneuve', gpName: 'GP do Canadá', country: 'Canadá', city: 'Montreal',
    laps: 70, simLaps: 24, lengthKm: 4.361, corners: 14, isSprint: true, dateLabel: '24/05/2026',
    surfaceNote: 'Forte exigência de frenagem, tração e respeito ao Muro dos Campeões.',
    historyContext: 'Ilha de Notre-Dame marcada por corridas imprevisíveis e Safety Car.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 73.1, pitLossSec: 20.1,
    characteristics: { straightWeight: 0.36, aeroWeight: 0.1, lowCornerWeight: 0.22, highCornerWeight: 0.08, brakingWeight: 0.24, tireWearFactor: 0.92, rainChance: 0.28, overtakeDifficulty: 0.26 },
    points: buildLoop([[140, 430], [580, 450], [840, 410], [870, 300], [780, 210], [540, 190], [300, 170], [150, 220], [110, 330]]),
    pitIndexStart: 46, pitIndexEnd: 6,
  },
  {
    id: 'monaco', name: 'Circuit de Monaco', gpName: 'GP de Mônaco', country: 'Mônaco', city: 'Monte Carlo',
    laps: 78, simLaps: 24, lengthKm: 3.337, corners: 19, isSprint: false, dateLabel: '07/06/2026',
    surfaceNote: 'Baixíssimo desgaste de pneus; classificação define praticamente a corrida.',
    historyContext: 'A joia histórica da coroa do automobilismo mundial.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 72.6, pitLossSec: 22.8,
    characteristics: { straightWeight: 0.06, aeroWeight: 0.26, lowCornerWeight: 0.4, highCornerWeight: 0.08, brakingWeight: 0.2, tireWearFactor: 0.72, rainChance: 0.18, overtakeDifficulty: 0.9 },
    points: buildLoop([[200, 460], [520, 470], [730, 420], [860, 350], [810, 240], [650, 250], [560, 160], [410, 140], [340, 250], [240, 190], [130, 280], [140, 390]]),
    pitIndexStart: 62, pitIndexEnd: 8,
  },
  {
    id: 'barcelona', name: 'Circuit de Barcelona-Catalunya', gpName: 'GP de Barcelona-Catalunya', country: 'Espanha', city: 'Barcelona',
    laps: 66, simLaps: 22, lengthKm: 4.657, corners: 14, isSprint: false, dateLabel: '14/06/2026',
    surfaceNote: 'Referência suprema de equilíbrio aerodinâmico e desgaste lateral.',
    historyContext: 'Etapa clássica europeia de validação de pacotes técnicos.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 75.9, pitLossSec: 21.8,
    characteristics: { straightWeight: 0.2, aeroWeight: 0.32, lowCornerWeight: 0.16, highCornerWeight: 0.22, brakingWeight: 0.1, tireWearFactor: 1.22, rainChance: 0.14, overtakeDifficulty: 0.48 },
    points: buildLoop([[200, 460], [650, 460], [820, 380], [770, 220], [620, 160], [460, 140], [330, 200], [240, 150], [120, 260], [130, 380]]),
    pitIndexStart: 50, pitIndexEnd: 7,
  },
  {
    id: 'spielberg', name: 'Red Bull Ring', gpName: 'GP da Áustria', country: 'Áustria', city: 'Spielberg',
    laps: 71, simLaps: 24, lengthKm: 4.318, corners: 10, isSprint: false, dateLabel: '28/06/2026',
    surfaceNote: 'Volta curta com grandes subidas e três zonas claras de ultrapassagem.',
    historyContext: 'Cenário alpino com disputas intensas em poucas curvas.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 65.8, pitLossSec: 20.4,
    characteristics: { straightWeight: 0.34, aeroWeight: 0.14, lowCornerWeight: 0.18, highCornerWeight: 0.14, brakingWeight: 0.2, tireWearFactor: 1.06, rainChance: 0.32, overtakeDifficulty: 0.24 },
    points: buildLoop([[180, 450], [680, 460], [850, 380], [820, 190], [640, 150], [430, 160], [260, 210], [130, 310]]),
    pitIndexStart: 40, pitIndexEnd: 6,
  },
  {
    id: 'silverstone', name: 'Silverstone Circuit', gpName: 'GP da Grã-Bretanha', country: 'Reino Unido', city: 'Silverstone',
    laps: 52, simLaps: 22, lengthKm: 5.891, corners: 18, isSprint: true, dateLabel: '05/07/2026',
    surfaceNote: 'Cargas laterais altíssimas em Maggotts-Becketts exigem pneus resistentes.',
    historyContext: 'Berço do Campeonato Mundial desde 1950.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 87.2, pitLossSec: 21.8,
    characteristics: { straightWeight: 0.2, aeroWeight: 0.32, lowCornerWeight: 0.1, highCornerWeight: 0.28, brakingWeight: 0.1, tireWearFactor: 1.26, rainChance: 0.42, overtakeDifficulty: 0.32 },
    points: buildLoop([[220, 480], [620, 480], [760, 420], [850, 280], [760, 140], [580, 120], [480, 210], [380, 130], [220, 160], [120, 260], [160, 380]]),
    pitIndexStart: 56, pitIndexEnd: 7,
  },
  {
    id: 'spa', name: 'Circuit de Spa-Francorchamps', gpName: 'GP da Bélgica', country: 'Bélgica', city: 'Stavelot',
    laps: 44, simLaps: 20, lengthKm: 7.004, corners: 19, isSprint: false, dateLabel: '19/07/2026',
    surfaceNote: 'Maior pista do calendário com microclimas distintos entre setores.',
    historyContext: 'Eau Rouge, Raidillon e a longa reta Kemmel desafiam pilotos e engenharia.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 105.4, pitLossSec: 22.8,
    characteristics: { straightWeight: 0.34, aeroWeight: 0.24, lowCornerWeight: 0.08, highCornerWeight: 0.24, brakingWeight: 0.1, tireWearFactor: 1.12, rainChance: 0.48, overtakeDifficulty: 0.22 },
    points: buildLoop([[140, 440], [420, 470], [760, 440], [880, 320], [820, 160], [640, 120], [460, 180], [340, 140], [200, 220], [115, 340]]),
    pitIndexStart: 50, pitIndexEnd: 7,
  },
  {
    id: 'hungaroring', name: 'Hungaroring', gpName: 'GP da Hungria', country: 'Hungria', city: 'Budapeste',
    laps: 70, simLaps: 24, lengthKm: 4.381, corners: 14, isSprint: false, dateLabel: '26/07/2026',
    surfaceNote: 'Quente e travado; exige máximo downforce e tração limpa.',
    historyContext: 'Conhecido como "Mônaco sem muros" pela sequência incessante de curvas.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 77.6, pitLossSec: 21.6,
    characteristics: { straightWeight: 0.12, aeroWeight: 0.32, lowCornerWeight: 0.28, highCornerWeight: 0.12, brakingWeight: 0.16, tireWearFactor: 1.14, rainChance: 0.2, overtakeDifficulty: 0.68 },
    points: buildLoop([[200, 460], [640, 460], [830, 390], [810, 260], [660, 220], [610, 310], [470, 340], [420, 210], [280, 120], [140, 190], [140, 350]]),
    pitIndexStart: 56, pitIndexEnd: 7,
  },
  {
    id: 'zandvoort', name: 'Circuit Zandvoort', gpName: 'GP da Holanda', country: 'Holanda', city: 'Zandvoort',
    laps: 72, simLaps: 24, lengthKm: 4.259, corners: 14, isSprint: true, dateLabel: '23/08/2026',
    surfaceNote: 'Curvas inclinadas (banking) à beira do mar e ventos fortes.',
    historyContext: 'Pista estreita e vibrante com enorme carga aerodinâmica.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 72.1, pitLossSec: 20.5,
    characteristics: { straightWeight: 0.16, aeroWeight: 0.32, lowCornerWeight: 0.18, highCornerWeight: 0.22, brakingWeight: 0.12, tireWearFactor: 1.16, rainChance: 0.34, overtakeDifficulty: 0.64 },
    points: buildLoop([[180, 460], [620, 460], [830, 390], [840, 250], [720, 140], [520, 180], [420, 140], [260, 180], [130, 280], [140, 390]]),
    pitIndexStart: 50, pitIndexEnd: 7,
  },
  {
    id: 'monza', name: 'Autodromo Nazionale Monza', gpName: 'GP da Itália', country: 'Itália', city: 'Monza',
    laps: 53, simLaps: 22, lengthKm: 5.793, corners: 11, isSprint: false, dateLabel: '06/09/2026',
    surfaceNote: 'Configuração de mínimo arrasto e freadas violentas nas chicanes.',
    historyContext: 'O Templo da Velocidade, palco histórico desde 1922.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 80.5, pitLossSec: 23.4,
    characteristics: { straightWeight: 0.44, aeroWeight: 0.08, lowCornerWeight: 0.1, highCornerWeight: 0.16, brakingWeight: 0.22, tireWearFactor: 0.86, rainChance: 0.16, overtakeDifficulty: 0.2 },
    points: buildLoop([[180, 440], [720, 440], [870, 380], [850, 230], [720, 160], [500, 150], [340, 190], [210, 140], [110, 220], [120, 360]]),
    pitIndexStart: 50, pitIndexEnd: 7,
  },
  {
    id: 'madring', name: 'Madring (Circuit de Madrid)', gpName: 'GP de Madri', country: 'Espanha', city: 'Madri',
    laps: 57, simLaps: 22, lengthKm: 5.414, corners: 22, isSprint: false, dateLabel: '13/09/2026',
    surfaceNote: 'Estreia 2026 combinando setores urbanos e curva parabólica inclinada.',
    historyContext: 'Novo circuito híbrido construído ao redor do complexo IFEMA em Madri.',
    verification: { isReal: true, source: 'Formula 1 & Madring Official 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 88.8, pitLossSec: 21.8,
    characteristics: { straightWeight: 0.24, aeroWeight: 0.24, lowCornerWeight: 0.22, highCornerWeight: 0.16, brakingWeight: 0.14, tireWearFactor: 1.04, rainChance: 0.11, overtakeDifficulty: 0.4 },
    points: buildLoop([[190, 460], [640, 460], [840, 410], [860, 260], [710, 160], [550, 170], [450, 250], [340, 140], [170, 180], [125, 320]]),
    pitIndexStart: 50, pitIndexEnd: 7,
  },
  {
    id: 'baku', name: 'Baku City Circuit', gpName: 'GP do Azerbaijão', country: 'Azerbaijão', city: 'Baku',
    laps: 51, simLaps: 20, lengthKm: 6.003, corners: 20, isSprint: false, dateLabel: '26/09/2026',
    surfaceNote: 'Contraste brutal entre o miolo travado do castelo e a reta de 2,2 km.',
    historyContext: 'Corrida de rua famosa por reviravoltas estratégicas e vácuo intenso.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 102.5, pitLossSec: 21.4,
    characteristics: { straightWeight: 0.38, aeroWeight: 0.12, lowCornerWeight: 0.26, highCornerWeight: 0.06, brakingWeight: 0.18, tireWearFactor: 0.9, rainChance: 0.09, overtakeDifficulty: 0.24 },
    points: buildLoop([[140, 450], [740, 450], [870, 400], [860, 260], [720, 240], [680, 150], [460, 140], [310, 190], [200, 160], [115, 290]]),
    pitIndexStart: 50, pitIndexEnd: 7,
  },
  {
    id: 'singapore', name: 'Marina Bay Street Circuit', gpName: 'GP de Singapura', country: 'Singapura', city: 'Singapura',
    laps: 62, simLaps: 22, lengthKm: 4.927, corners: 19, isSprint: true, dateLabel: '11/10/2026',
    surfaceNote: 'Calor extremo, alta umidade e desgaste físico severo dos pilotos.',
    historyContext: 'A corrida noturna original da categoria moderna.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 94.8, pitLossSec: 24.4,
    characteristics: { straightWeight: 0.14, aeroWeight: 0.24, lowCornerWeight: 0.34, highCornerWeight: 0.08, brakingWeight: 0.2, tireWearFactor: 1.18, rainChance: 0.32, overtakeDifficulty: 0.72 },
    points: buildLoop([[200, 460], [580, 460], [810, 430], [860, 310], [740, 230], [660, 150], [440, 140], [320, 220], [190, 170], [120, 290], [140, 400]]),
    pitIndexStart: 56, pitIndexEnd: 7,
  },
  {
    id: 'cota', name: 'Circuit of the Americas', gpName: 'GP dos Estados Unidos', country: 'Estados Unidos', city: 'Austin',
    laps: 56, simLaps: 22, lengthKm: 5.513, corners: 20, isSprint: false, dateLabel: '25/10/2026',
    surfaceNote: 'Pista ondulada com combinação exigente de Esses rápidos e freada forte.',
    historyContext: 'Inspirado em trechos clássicos mundiais no coração do Texas.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 95.1, pitLossSec: 21.8,
    characteristics: { straightWeight: 0.22, aeroWeight: 0.28, lowCornerWeight: 0.16, highCornerWeight: 0.22, brakingWeight: 0.12, tireWearFactor: 1.3, rainChance: 0.12, overtakeDifficulty: 0.3 },
    points: buildLoop([[200, 470], [620, 470], [830, 420], [860, 280], [720, 150], [590, 210], [480, 140], [380, 210], [280, 130], [150, 210], [120, 360]]),
    pitIndexStart: 56, pitIndexEnd: 7,
  },
  {
    id: 'mexico', name: 'Autódromo Hermanos Rodríguez', gpName: 'GP da Cidade do México', country: 'México', city: 'Cidade do México',
    laps: 71, simLaps: 24, lengthKm: 4.304, corners: 17, isSprint: false, dateLabel: '01/11/2026',
    surfaceNote: 'Altitude de 2.200m reduz densidade do ar e desafia refrigeração.',
    historyContext: 'Atmosfera eletrizante na passagem do estádio Foro Sol.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 77.9, pitLossSec: 22.0,
    characteristics: { straightWeight: 0.34, aeroWeight: 0.18, lowCornerWeight: 0.22, highCornerWeight: 0.1, brakingWeight: 0.16, tireWearFactor: 1.0, rainChance: 0.14, overtakeDifficulty: 0.36 },
    points: buildLoop([[180, 450], [700, 450], [850, 370], [810, 210], [650, 150], [470, 170], [310, 240], [190, 200], [120, 320]]),
    pitIndexStart: 46, pitIndexEnd: 6,
  },
  {
    id: 'interlagos', name: 'Autódromo José Carlos Pace (Interlagos)', gpName: 'GP de São Paulo', country: 'Brasil', city: 'São Paulo',
    laps: 71, simLaps: 24, lengthKm: 4.309, corners: 15, isSprint: false, dateLabel: '08/11/2026',
    surfaceNote: 'Traçado anti-horário ondulado com clima altamente instável.',
    historyContext: 'Palco lendário de decisões históricas no automobilismo brasileiro e mundial.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 71.8, pitLossSec: 20.6,
    characteristics: { straightWeight: 0.26, aeroWeight: 0.2, lowCornerWeight: 0.22, highCornerWeight: 0.16, brakingWeight: 0.16, tireWearFactor: 1.15, rainChance: 0.38, overtakeDifficulty: 0.28 },
    points: buildLoop([[260, 470], [680, 470], [840, 390], [810, 260], [660, 220], [610, 310], [470, 340], [420, 210], [280, 120], [140, 190], [140, 350]]),
    pitIndexStart: 56, pitIndexEnd: 8,
  },
  {
    id: 'lasvegas', name: 'Las Vegas Strip Circuit', gpName: 'GP de Las Vegas', country: 'Estados Unidos', city: 'Las Vegas',
    laps: 50, simLaps: 20, lengthKm: 6.201, corners: 17, isSprint: false, dateLabel: '21/11/2026',
    surfaceNote: 'Asfalto frio durante a noite dificulta aquecimento dos pneus.',
    historyContext: 'Longa reta iluminada ao longo da famosa Las Vegas Strip.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 94.2, pitLossSec: 21.0,
    characteristics: { straightWeight: 0.42, aeroWeight: 0.1, lowCornerWeight: 0.18, highCornerWeight: 0.1, brakingWeight: 0.2, tireWearFactor: 0.84, rainChance: 0.04, overtakeDifficulty: 0.22 },
    points: buildLoop([[140, 440], [760, 440], [880, 350], [840, 180], [620, 140], [380, 150], [180, 190], [115, 310]]),
    pitIndexStart: 40, pitIndexEnd: 6,
  },
  {
    id: 'lusail', name: 'Lusail International Circuit', gpName: 'GP do Catar', country: 'Catar', city: 'Lusail',
    laps: 57, simLaps: 22, lengthKm: 5.419, corners: 16, isSprint: false, dateLabel: '29/11/2026',
    surfaceNote: 'Sequência veloz de curvas médias/rápidas exige gestão extrema de borracha.',
    historyContext: 'Corrida noturna no deserto sob holofotes intensos.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 82.6, pitLossSec: 22.8,
    characteristics: { straightWeight: 0.22, aeroWeight: 0.3, lowCornerWeight: 0.12, highCornerWeight: 0.26, brakingWeight: 0.1, tireWearFactor: 1.34, rainChance: 0.02, overtakeDifficulty: 0.44 },
    points: buildLoop([[190, 460], [680, 460], [860, 360], [830, 180], [670, 130], [500, 210], [360, 140], [170, 190], [120, 330]]),
    pitIndexStart: 46, pitIndexEnd: 6,
  },
  {
    id: 'yasmarina', name: 'Yas Marina Circuit', gpName: 'GP de Abu Dhabi', country: 'Emirados Árabes', city: 'Abu Dhabi',
    laps: 58, simLaps: 22, lengthKm: 5.281, corners: 16, isSprint: false, dateLabel: '06/12/2026',
    surfaceNote: 'Encerramento do pôr do sol para a noite com temperatura decrescente.',
    historyContext: 'Palco tradicional do desfecho do campeonato mundial.',
    verification: { isReal: true, source: 'Formula 1 Official Calendar 2026', verifiedAt: VERIFIED_DATE, confidence: 'alta' },
    baseLapTimeSec: 85.4, pitLossSec: 21.8,
    characteristics: { straightWeight: 0.26, aeroWeight: 0.22, lowCornerWeight: 0.2, highCornerWeight: 0.14, brakingWeight: 0.18, tireWearFactor: 1.0, rainChance: 0.02, overtakeDifficulty: 0.34 },
    points: buildLoop([[180, 460], [680, 460], [850, 380], [830, 220], [670, 150], [490, 160], [350, 230], [210, 170], [120, 290]]),
    pitIndexStart: 46, pitIndexEnd: 6,
  },
];

// VERIFIED 2026 FORMULA 1 TEAMS (11 TEAMS)
export const REAL_TEAMS_2026: Omit<Team, 'driverIds'>[] = [
  {
    id: 'mclaren', name: 'McLaren', shortName: 'MCL', country: 'Reino Unido', baseCity: 'Woking', powerUnit: 'Mercedes',
    principalName: 'Andrea Stella', logo: 'wing', difficulty: 'Líder',
    livery: defaultLivery('#EA580C', '#16191F', '#F4F5F7', 'wedge', 'APEX AERO', 'gloss'),
    philosophy: 'aero', aiPersonality: 'developer', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 94, fanbase: 92, budget: 36000000,
    car: { topSpeed: 88, aero: 93, lowSpeedCornering: 89, highSpeedCornering: 92, acceleration: 89, braking: 90, reliability: 88, energyEfficiency: 88, tireWearControl: 90 },
    facilities: { factory: 5, windTunnel: 5, simulator: 5, pitCrew: 5, medical: 4 },
    staff: [], unlockedTech: ['aero_1', 'aero_2', 'sus_1'], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 9,
    historySummary: 'Uma das equipes mais vitoriosas da história, em grande fase técnica na entrada da era 2026.',
    boardConfidence: 86,
  },
  {
    id: 'ferrari', name: 'Ferrari', shortName: 'FER', country: 'Itália', baseCity: 'Maranello', powerUnit: 'Ferrari',
    principalName: 'Fred Vasseur', logo: 'shield', difficulty: 'Líder',
    livery: defaultLivery('#C8102E', '#14171D', '#FACC15', 'split', 'SCUDERIA', 'gloss'),
    philosophy: 'power', aiPersonality: 'aggressive', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 96, fanbase: 99, budget: 38000000,
    car: { topSpeed: 91, aero: 89, lowSpeedCornering: 90, highSpeedCornering: 87, acceleration: 91, braking: 89, reliability: 86, energyEfficiency: 87, tireWearControl: 87 },
    facilities: { factory: 5, windTunnel: 5, simulator: 5, pitCrew: 4, medical: 5 },
    staff: [], unlockedTech: ['aero_1', 'pwr_1', 'pwr_2'], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 16,
    historySummary: 'A escuderia mais tradicional do grid, reunindo Leclerc e Hamilton sob a nova regulamentação.',
    boardConfidence: 84,
  },
  {
    id: 'mercedes', name: 'Mercedes', shortName: 'MER', country: 'Reino Unido', baseCity: 'Brackley', powerUnit: 'Mercedes',
    principalName: 'Toto Wolff', logo: 'hexagon', difficulty: 'Líder',
    livery: defaultLivery('#9CA3AF', '#111419', '#06B6D4', 'gradient_flow', 'SILVER LAB', 'metallic'),
    philosophy: 'consistency', aiPersonality: 'balanced', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 92, fanbase: 88, budget: 35000000,
    car: { topSpeed: 89, aero: 88, lowSpeedCornering: 87, highSpeedCornering: 88, acceleration: 89, braking: 89, reliability: 92, energyEfficiency: 91, tireWearControl: 86 },
    facilities: { factory: 5, windTunnel: 5, simulator: 5, pitCrew: 4, medical: 5 },
    staff: [], unlockedTech: ['pwr_1', 'coo_1', 'str_1'], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 8,
    historySummary: 'Referência em unidades híbridas, apostando na dupla Russell e Kimi Antonelli em 2026.',
    boardConfidence: 82,
  },
  {
    id: 'redbull', name: 'Red Bull Racing', shortName: 'RBR', country: 'Reino Unido', baseCity: 'Milton Keynes', powerUnit: 'Red Bull Ford',
    principalName: 'Laurent Mekies', logo: 'bolt', difficulty: 'Líder',
    livery: defaultLivery('#1E293B', '#0B1020', '#E11D2E', 'chevron', 'VELOCITY', 'matte'),
    philosophy: 'aero', aiPersonality: 'aggressive', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 93, fanbase: 90, budget: 36000000,
    car: { topSpeed: 89, aero: 91, lowSpeedCornering: 86, highSpeedCornering: 90, acceleration: 88, braking: 88, reliability: 84, energyEfficiency: 85, tireWearControl: 87 },
    facilities: { factory: 5, windTunnel: 5, simulator: 5, pitCrew: 5, medical: 4 },
    staff: [], unlockedTech: ['aero_1', 'pwr_1', 'cha_1'], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 6,
    historySummary: 'Estreando a unidade própria Red Bull Ford com Max Verstappen liderando o projeto.',
    boardConfidence: 82,
  },
  {
    id: 'astonmartin', name: 'Aston Martin', shortName: 'AMR', country: 'Reino Unido', baseCity: 'Silverstone', powerUnit: 'Honda',
    principalName: 'Diretoria Esportiva', logo: 'crest', difficulty: 'Intermediária',
    livery: defaultLivery('#0F5132', '#0A100D', '#A3E635', 'wings', 'HERITAGE', 'metallic'),
    philosophy: 'consistency', aiPersonality: 'developer', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 78, fanbase: 74, budget: 29000000,
    car: { topSpeed: 82, aero: 84, lowSpeedCornering: 83, highSpeedCornering: 82, acceleration: 83, braking: 83, reliability: 82, energyEfficiency: 84, tireWearControl: 82 },
    facilities: { factory: 5, windTunnel: 5, simulator: 4, pitCrew: 4, medical: 4 },
    staff: [], unlockedTech: ['aero_1', 'coo_1'], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 0,
    historySummary: 'Nova parceria oficial com a Honda e campus moderno em Silverstone buscando o topo.',
    boardConfidence: 72,
  },
  {
    id: 'williams', name: 'Williams', shortName: 'WIL', country: 'Reino Unido', baseCity: 'Grove', powerUnit: 'Mercedes',
    principalName: 'James Vowles', logo: 'apex', difficulty: 'Intermediária',
    livery: defaultLivery('#1D4ED8', '#0D1321', '#38BDF8', 'stripes', 'GROVE', 'gloss'),
    philosophy: 'power', aiPersonality: 'developer', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 76, fanbase: 79, budget: 23000000,
    car: { topSpeed: 86, aero: 80, lowSpeedCornering: 78, highSpeedCornering: 80, acceleration: 83, braking: 81, reliability: 84, energyEfficiency: 83, tireWearControl: 80 },
    facilities: { factory: 4, windTunnel: 3, simulator: 4, pitCrew: 4, medical: 3 },
    staff: [], unlockedTech: ['pwr_1', 'sus_1'], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 9,
    historySummary: 'Gigante em reconstrução sob James Vowles, contando com Albon e Carlos Sainz.',
    boardConfidence: 74,
  },
  {
    id: 'alpine', name: 'Alpine', shortName: 'ALP', country: 'França', baseCity: 'Enstone', powerUnit: 'Mercedes',
    principalName: 'Comitê Executivo', logo: 'wing', difficulty: 'Intermediária',
    livery: defaultLivery('#0284C7', '#11161E', '#EC4899', 'split', 'ENSTONE', 'satin'),
    philosophy: 'aero', aiPersonality: 'balanced', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 68, fanbase: 64, budget: 21000000,
    car: { topSpeed: 83, aero: 79, lowSpeedCornering: 78, highSpeedCornering: 79, acceleration: 81, braking: 79, reliability: 81, energyEfficiency: 82, tireWearControl: 78 },
    facilities: { factory: 4, windTunnel: 4, simulator: 3, pitCrew: 3, medical: 3 },
    staff: [], unlockedTech: ['pwr_1'], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 2,
    historySummary: 'Em 2026 passa a utilizar unidades de potência Mercedes junto de Gasly e Colapinto.',
    boardConfidence: 66,
  },
  {
    id: 'racingbulls', name: 'Racing Bulls', shortName: 'RB', country: 'Itália', baseCity: 'Faenza', powerUnit: 'Red Bull Ford',
    principalName: 'Direção Técnica Faenza', logo: 'bolt', difficulty: 'Desafiadora',
    livery: defaultLivery('#F3F4F6', '#1D4ED8', '#E11D2E', 'chevron', 'FAENZA', 'gloss'),
    philosophy: 'youth', aiPersonality: 'aggressive', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 62, fanbase: 60, budget: 19000000,
    car: { topSpeed: 79, aero: 78, lowSpeedCornering: 77, highSpeedCornering: 78, acceleration: 79, braking: 78, reliability: 79, energyEfficiency: 78, tireWearControl: 77 },
    facilities: { factory: 3, windTunnel: 3, simulator: 3, pitCrew: 3, medical: 3 },
    staff: [], unlockedTech: ['cha_1'], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 0,
    historySummary: 'Equipe formadora de talentos com Liam Lawson e Arvid Lindblad.',
    boardConfidence: 68,
  },
  {
    id: 'haas', name: 'Haas', shortName: 'HAS', country: 'Estados Unidos', baseCity: 'Kannapolis', powerUnit: 'Ferrari',
    principalName: 'Ayao Komatsu', logo: 'shield', difficulty: 'Desafiadora',
    livery: defaultLivery('#16191F', '#F3F4F6', '#E11D2E', 'minimal', 'KANNAPOLIS', 'matte'),
    philosophy: 'consistency', aiPersonality: 'conservative', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 58, fanbase: 58, budget: 17500000,
    car: { topSpeed: 80, aero: 76, lowSpeedCornering: 76, highSpeedCornering: 75, acceleration: 79, braking: 77, reliability: 79, energyEfficiency: 78, tireWearControl: 76 },
    facilities: { factory: 3, windTunnel: 3, simulator: 3, pitCrew: 3, medical: 3 },
    staff: [], unlockedTech: [], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 0,
    historySummary: 'Operação enxuta comandada por Ayao Komatsu com Ocon e Oliver Bearman.',
    boardConfidence: 66,
  },
  {
    id: 'audi', name: 'Audi', shortName: 'AUD', country: 'Suíça', baseCity: 'Hinwil', powerUnit: 'Audi',
    principalName: 'Mattia Binotto', logo: 'hexagon', difficulty: 'Desafiadora',
    livery: defaultLivery('#374151', '#111419', '#E11D2E', 'gradient_flow', 'HINWIL WORK', 'metallic'),
    philosophy: 'power', aiPersonality: 'developer', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 64, fanbase: 68, budget: 24000000,
    car: { topSpeed: 76, aero: 75, lowSpeedCornering: 75, highSpeedCornering: 74, acceleration: 76, braking: 76, reliability: 74, energyEfficiency: 77, tireWearControl: 75 },
    facilities: { factory: 4, windTunnel: 4, simulator: 4, pitCrew: 3, medical: 4 },
    staff: [], unlockedTech: ['coo_1'], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 0,
    historySummary: 'Operação oficial de fábrica assumindo a estrutura de Hinwil com Gabriel Bortoleto e Nico Hülkenberg.',
    boardConfidence: 70,
  },
  {
    id: 'cadillac', name: 'Cadillac', shortName: 'CAD', country: 'Estados Unidos', baseCity: 'Fishers', powerUnit: 'Ferrari',
    principalName: 'Marcin Budkowski', logo: 'crest', difficulty: 'Desafiadora',
    livery: defaultLivery('#111827', '#9CA3AF', '#D97706', 'wings', 'DETROIT', 'metallic'),
    philosophy: 'consistency', aiPersonality: 'conservative', isPlayer: false,
    verification: { isReal: true, source: 'FIA / Formula 1 2026 Entry List', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de jogo e orçamento são simulados.' },
    reputation: 52, fanbase: 62, budget: 20000000,
    car: { topSpeed: 75, aero: 72, lowSpeedCornering: 72, highSpeedCornering: 71, acceleration: 74, braking: 73, reliability: 75, energyEfficiency: 73, tireWearControl: 73 },
    facilities: { factory: 3, windTunnel: 3, simulator: 3, pitCrew: 3, medical: 3 },
    staff: [], unlockedTech: [], activeUpgrades: [],
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0, historyTitles: 0,
    historySummary: 'Nova 11ª equipe do grid em 2026, estreando com os experientes Sergio Pérez e Valtteri Bottas.',
    boardConfidence: 72,
  },
];

function makeDriver(
  id: string,
  name: string,
  code: string,
  nationality: string,
  birthDate: string,
  age: number,
  number: number,
  personality: Driver['personality'],
  drivingStyle: Driver['drivingStyle'],
  overall: number,
  potential: number,
  teamId: string | null,
  salary: number,
  years: number,
  isReal: boolean,
  bio: string,
  suitPrimary: string,
  helmetPrimary: string,
  helmetSecondary: string,
  careerWins = 0,
  careerPodiums = 0,
  careerTitles = 0
): Driver {
  const v = (offset: number) => Math.max(40, Math.min(99, Math.round(overall + offset)));
  const exp = Math.max(30, Math.min(99, Math.round((age - 17) * 5.1)));
  return {
    id,
    name,
    code,
    nationality,
    birthDate,
    age,
    number,
    personality,
    drivingStyle,
    biography: bio,
    verification: isReal
      ? { isReal: true, source: 'FIA / Formula 1 2026 Roster', verifiedAt: VERIFIED_DATE, confidence: 'alta', note: 'Atributos de simulação são estimativas fictícias de jogo.' }
      : { isReal: false, source: 'Universo APEX (Ficcional)', verifiedAt: VERIFIED_DATE, confidence: 'ficcional' },
    visuals: {
      skinTone: '#D6A583',
      hairColor: '#2B1F19',
      helmetPrimary,
      helmetSecondary,
      helmetVisor: '#0F172A',
      suitPrimary,
      suitAccent: helmetSecondary,
    },
    popularity: Math.max(30, Math.min(99, Math.round(overall * 0.88 + careerWins * 1.1))),
    marketValue: Math.round(Math.pow(overall / 55, 4.1) * 2400000),
    morale: 78,
    fatigue: 5,
    relationshipScore: 72,
    stats: {
      overall,
      qualifying: v(personality === 'aggressive' ? 2 : 0),
      racePace: v(personality === 'consistent' ? 2 : 1),
      consistency: v(personality === 'consistent' ? 5 : personality === 'hotheaded' ? -5 : 1),
      tireManagement: v(personality === 'calculating' ? 4 : personality === 'aggressive' ? -2 : 1),
      wetWeather: v(drivingStyle === 'Especialista em Chuva' ? 6 : 0),
      racecraft: v(personality === 'aggressive' ? 3 : 1),
      technicalFeedback: Math.max(45, Math.min(98, Math.round(exp * 0.55 + overall * 0.42))),
      adaptability: v(age <= 24 ? 3 : 1),
      experience: exp,
      potential,
    },
    contract: teamId
      ? {
          teamId,
          salaryPerRace: salary,
          yearsRemaining: years,
          buyoutFee: Math.round(salary * 5),
          bonusPerPodium: Math.round(salary * 0.35),
          role: 'Igualitário',
        }
      : null,
    seasonPoints: 0, seasonWins: 0, seasonPodiums: 0, seasonPoles: 0,
    careerWins, careerPodiums, careerTitles, careerPoints: careerPodiums * 16,
    lastResults: [],
  };
}

export function createInitialDrivers2026(): Driver[] {
  return [
    // McLaren
    makeDriver('norris', 'Lando Norris', 'NOR', 'Reino Unido', '13/11/1999', 26, 1, 'charismatic', 'Agressivo em Curvas', 93, 95, 'mclaren', 1500000, 3, true, 'Piloto oficial McLaren na temporada 2026.', '#EA580C', '#D9F99D', '#111827', 10, 36, 1),
    makeDriver('piastri', 'Oscar Piastri', 'PIA', 'Austrália', '06/04/2001', 25, 81, 'calculating', 'Ritmo Constante', 90, 95, 'mclaren', 1100000, 3, true, 'Talento frio e preciso da McLaren.', '#EA580C', '#1D4ED8', '#EA580C', 6, 20, 0),
    // Mercedes
    makeDriver('russell', 'George Russell', 'RUS', 'Reino Unido', '15/02/1998', 28, 63, 'calculating', 'Freio Tardio', 91, 93, 'mercedes', 1350000, 2, true, 'Líder técnico da Mercedes na era 2026.', '#111419', '#06B6D4', '#F3F4F6', 5, 22, 0),
    makeDriver('antonelli', 'Kimi Antonelli', 'ANT', 'Itália', '25/08/2006', 20, 12, 'aggressive', 'Agressivo em Curvas', 84, 96, 'mercedes', 620000, 3, true, 'Jovem prodígio italiano promovido à Mercedes.', '#111419', '#1D4ED8', '#F3F4F6', 0, 2, 0),
    // Ferrari
    makeDriver('leclerc', 'Charles Leclerc', 'LEC', 'Mônaco', '16/10/1997', 29, 16, 'charismatic', 'Freio Tardio', 92, 95, 'ferrari', 1550000, 3, true, 'Especialista em voltas rápidas pela Ferrari.', '#C8102E', '#C8102E', '#F3F4F6', 8, 46, 0),
    makeDriver('hamilton', 'Lewis Hamilton', 'HAM', 'Reino Unido', '07/01/1985', 41, 44, 'consistent', 'Especialista em Chuva', 91, 91, 'ferrari', 1800000, 2, true, 'Heptacampeão mundial competindo pela Ferrari.', '#C8102E', '#FACC15', '#16191F', 105, 202, 7),
    // Red Bull
    makeDriver('verstappen', 'Max Verstappen', 'VER', 'Holanda', '30/09/1997', 29, 3, 'aggressive', 'Especialista em Chuva', 96, 97, 'redbull', 1950000, 3, true, 'Referência de ritmo absoluto na Red Bull Racing.', '#1E293B', '#F3F4F6', '#E11D2E', 65, 118, 4),
    makeDriver('hadjar', 'Isack Hadjar', 'HAD', 'França', '28/09/2004', 22, 6, 'hotheaded', 'Freio Tardio', 82, 91, 'redbull', 480000, 2, true, 'Jovem agressivo promovido ao assento da Red Bull.', '#1E293B', '#E11D2E', '#F3F4F6', 0, 1, 0),
    // Aston Martin
    makeDriver('alonso', 'Fernando Alonso', 'ALO', 'Espanha', '29/07/1981', 45, 14, 'calculating', 'Suave em Pneus', 89, 89, 'astonmartin', 1200000, 1, true, 'Bicampeão mundial famoso pela inteligência de corrida.', '#0F5132', '#0284C7', '#FACC15', 32, 106, 2),
    makeDriver('stroll', 'Lance Stroll', 'STR', 'Canadá', '29/10/1998', 28, 18, 'consistent', 'Especialista em Chuva', 79, 81, 'astonmartin', 520000, 2, true, 'Piloto titular da Aston Martin.', '#0F5132', '#0F5132', '#A3E635', 0, 3, 0),
    // Alpine
    makeDriver('gasly', 'Pierre Gasly', 'GAS', 'França', '07/02/1996', 30, 10, 'consistent', 'Ritmo Constante', 84, 86, 'alpine', 640000, 2, true, 'Vencedor de GP comandando a Alpine.', '#0284C7', '#0284C7', '#EC4899', 1, 5, 0),
    makeDriver('colapinto', 'Franco Colapinto', 'COL', 'Argentina', '27/05/2003', 23, 43, 'charismatic', 'Agressivo em Curvas', 79, 89, 'alpine', 380000, 2, true, 'Talento argentino titular da Alpine em 2026.', '#0284C7', '#38BDF8', '#FACC15', 0, 0, 0),
    // Haas
    makeDriver('ocon', 'Esteban Ocon', 'OCO', 'França', '17/09/1996', 30, 31, 'aggressive', 'Ritmo Constante', 82, 84, 'haas', 540000, 2, true, 'Competitivo em disputas roda a roda na Haas.', '#16191F', '#E11D2E', '#F3F4F6', 1, 4, 0),
    makeDriver('bearman', 'Oliver Bearman', 'BEA', 'Reino Unido', '08/05/2005', 21, 87, 'calculating', 'Freio Tardio', 80, 91, 'haas', 390000, 2, true, 'Promessa britânica em ascensão na Haas.', '#16191F', '#1D4ED8', '#E11D2E', 0, 0, 0),
    // Williams
    makeDriver('albon', 'Alex Albon', 'ALB', 'Tailândia', '23/03/1996', 30, 23, 'consistent', 'Suave em Pneus', 85, 87, 'williams', 680000, 2, true, 'Piloto experiente na reconstrução da Williams.', '#1D4ED8', '#1D4ED8', '#F3F4F6', 0, 2, 0),
    makeDriver('sainz', 'Carlos Sainz', 'SAI', 'Espanha', '01/09/1994', 32, 55, 'calculating', 'Ritmo Constante', 88, 89, 'williams', 1050000, 3, true, 'Analítico e consistente, peça central da Williams.', '#1D4ED8', '#E11D2E', '#FACC15', 4, 27, 0),
    // Racing Bulls
    makeDriver('lawson', 'Liam Lawson', 'LAW', 'Nova Zelândia', '11/02/2002', 24, 30, 'aggressive', 'Freio Tardio', 80, 88, 'racingbulls', 420000, 2, true, 'Combativo e resiliente na Racing Bulls.', '#F3F4F6', '#E11D2E', '#111827', 0, 0, 0),
    makeDriver('lindblad', 'Arvid Lindblad', 'LIN', 'Reino Unido', '08/08/2007', 19, 41, 'aggressive', 'Agressivo em Curvas', 75, 92, 'racingbulls', 290000, 2, true, 'Estreante jovem da academia Red Bull na Racing Bulls.', '#F3F4F6', '#1D4ED8', '#E11D2E', 0, 0, 0),
    // Audi
    makeDriver('hulkenberg', 'Nico Hülkenberg', 'HUL', 'Alemanha', '19/08/1987', 39, 27, 'consistent', 'Suave em Pneus', 82, 82, 'audi', 580000, 2, true, 'Veterano muito forte em classificação pela Audi.', '#374151', '#E11D2E', '#16191F', 0, 0, 0),
    makeDriver('bortoleto', 'Gabriel Bortoleto', 'BOR', 'Brasil', '14/10/2004', 22, 5, 'calculating', 'Ritmo Constante', 81, 93, 'audi', 420000, 3, true, 'Representante brasileiro titular no projeto oficial da Audi.', '#374151', '#16A34A', '#FACC15', 0, 0, 0),
    // Cadillac
    makeDriver('perez', 'Sergio Pérez', 'PER', 'México', '26/01/1990', 36, 11, 'consistent', 'Suave em Pneus', 81, 81, 'cadillac', 620000, 2, true, 'Especialista em gestão de pneus liderando a estreia da Cadillac.', '#111827', '#D97706', '#111827', 6, 39, 0),
    makeDriver('bottas', 'Valtteri Bottas', 'BOT', 'Finlândia', '28/08/1989', 37, 77, 'consistent', 'Ritmo Constante', 80, 80, 'cadillac', 560000, 2, true, 'Vencedor de 10 GPs trazendo experiência técnica para a Cadillac.', '#111827', '#06B6D4', '#F3F4F6', 10, 67, 0),

    // Fictional Free Agents / Academy Talents (Clearly marked as fictional!)
    makeDriver('fa_ricardo', 'Rafael Monteiro', 'MON', 'Brasil', '12/04/2005', 21, 99, 'charismatic', 'Agressivo em Curvas', 74, 91, null, 250000, 1, false, 'Personagem fictício do universo APEX: jovem promessa brasileira de destaque em categorias de acesso.', '#16191F', '#16A34A', '#FACC15'),
    makeDriver('fa_elena', 'Alessia Conti', 'CON', 'Itália', '03/09/2003', 23, 88, 'calculating', 'Suave em Pneus', 75, 89, null, 260000, 1, false, 'Personagem fictício do universo APEX: reconhecida pelo excelente feedback técnico aos engenheiros.', '#16191F', '#E11D2E', '#F3F4F6'),
    makeDriver('fa_matias', 'Lucas Navarro', 'NAV', 'Argentina', '19/01/2004', 22, 71, 'aggressive', 'Freio Tardio', 72, 87, null, 220000, 1, false, 'Personagem fictício do universo APEX: arrojo natural em disputas diretas de posição.', '#16191F', '#0284C7', '#F3F4F6'),
    makeDriver('fa_kenji', 'Ren Sato', 'SAT', 'Japão', '28/06/2002', 24, 64, 'consistent', 'Especialista em Chuva', 74, 85, null, 240000, 1, false, 'Personagem fictício do universo APEX: pilotagem limpa e eficiente em condições molhadas.', '#16191F', '#F3F4F6', '#E11D2E'),
    makeDriver('fa_clara', 'Sofia Duarte', 'DUA', 'Portugal', '09/11/2003', 23, 29, 'charismatic', 'Ritmo Constante', 73, 88, null, 235000, 1, false, 'Personagem fictício do universo APEX: equilíbrio notável entre classificação e ritmo de corrida.', '#16191F', '#0F5132', '#E11D2E'),
    makeDriver('fa_finn', 'Mikkel Lind', 'LND', 'Finlândia', '15/02/1997', 29, 34, 'consistent', 'Suave em Pneus', 77, 78, null, 340000, 1, false, 'Personagem fictício do universo APEX: veterano confiável para ajudar equipes novas a pontuar.', '#16191F', '#38BDF8', '#16191F'),
  ];
}

export const TECH_TREE: TechNode[] = [
  // Aero
  { id: 'aero_1', department: 'aero', tier: 1, name: 'Asa Dianteira Ativa v2', description: 'Transição mais rápida entre Modo Reta e Modo Curva.', cost: 1600000, durationRaces: 1, effects: { aero: 4, topSpeed: 2 }, tradeoffNote: 'Pequena queda de estabilidade em frenagem pesada.' },
  { id: 'aero_2', department: 'aero', tier: 2, name: 'Assoalho Venturi Refinado', description: 'Aumenta carga aerodinâmica lateral sem sacrificar arrasto.', cost: 3400000, durationRaces: 2, requires: ['aero_1'], effects: { aero: 6, highSpeedCornering: 5 } },
  { id: 'aero_3', department: 'aero', tier: 3, name: 'Pacote Zero-Drag 2026', description: 'Sculpting radical de sidepods e difusor traseiro.', cost: 5800000, durationRaces: 3, requires: ['aero_2'], effects: { aero: 8, topSpeed: 4, highSpeedCornering: 4, reliability: -2 }, tradeoffNote: '-2 Confiabilidade térmica pelo empacotamento apertado.' },
  // Powertrain
  { id: 'pwr_1', department: 'powertrain', tier: 1, name: 'Calibração Híbrida 50/50', description: 'Entrega mais progressiva entre ICE e MGU-K nas saídas de curva.', cost: 1800000, durationRaces: 1, effects: { acceleration: 4, energyEfficiency: 3 } },
  { id: 'pwr_2', department: 'powertrain', tier: 2, name: 'Turbo de Resposta Rápida', description: 'Maximiza aceleração no Modo Ultrapassagem.', cost: 3800000, durationRaces: 2, requires: ['pwr_1'], effects: { topSpeed: 6, acceleration: 4, reliability: -1 }, tradeoffNote: '-1 Confiabilidade sob uso contínuo.' },
  { id: 'pwr_3', department: 'powertrain', tier: 3, name: 'Unidade Elétrica Spec-B', description: 'Novo inversor e recuperação regenerativa superior.', cost: 6200000, durationRaces: 3, requires: ['pwr_2'], effects: { topSpeed: 6, acceleration: 5, energyEfficiency: 7 } },
  // Chassis
  { id: 'cha_1', department: 'chassis', tier: 1, name: 'Monocoque Aliviado', description: 'Carbono de alto módulo reduz peso total do chassi.', cost: 1500000, durationRaces: 1, effects: { acceleration: 3, braking: 3, lowSpeedCornering: 2 } },
  { id: 'cha_2', department: 'chassis', tier: 2, name: 'Distribuição de Lastro', description: 'Agilidade superior em chicanes e curvas lentas.', cost: 3200000, durationRaces: 2, requires: ['cha_1'], effects: { lowSpeedCornering: 6, braking: 4 } },
  { id: 'cha_3', department: 'chassis', tier: 3, name: 'Chassi Evo Integrado', description: 'Rigidez torcional máxima em todo tipo de traçado.', cost: 5400000, durationRaces: 3, requires: ['cha_2'], effects: { lowSpeedCornering: 5, highSpeedCornering: 5, reliability: 3 } },
  // Suspension
  { id: 'sus_1', department: 'suspension', tier: 1, name: 'Geometria Anti-Dive', description: 'Freadas mais estáveis preservando pneus dianteiros.', cost: 1400000, durationRaces: 1, effects: { braking: 4, tireWearControl: 3 } },
  { id: 'sus_2', department: 'suspension', tier: 2, name: 'Push-Rod Traseiro Evo', description: 'Melhor absorção de zebras e tração constante.', cost: 3000000, durationRaces: 2, requires: ['sus_1'], effects: { tireWearControl: 6, lowSpeedCornering: 4 } },
  // Vehicle Dynamics
  { id: 'vd_1', department: 'vehicle_dynamics', tier: 1, name: 'Mapa Diferencial Dinâmico', description: 'Equilíbrio refinado entre entrada e saída de curva.', cost: 1450000, durationRaces: 1, effects: { lowSpeedCornering: 3, highSpeedCornering: 3 } },
  { id: 'vd_2', department: 'vehicle_dynamics', tier: 2, name: 'Controle de Plataforma Ativa', description: 'Mantém altura constante do assoalho em alta velocidade.', cost: 3100000, durationRaces: 2, requires: ['vd_1'], effects: { highSpeedCornering: 6, aero: 4 } },
  // Reliability
  { id: 'rel_1', department: 'reliability', tier: 1, name: 'Refrigeração Compacta', description: 'Evita superaquecimento em etapas quentes e altitude.', cost: 1300000, durationRaces: 1, effects: { reliability: 6, energyEfficiency: 2 } },
  { id: 'rel_2', department: 'reliability', tier: 2, name: 'Caixa de Câmbio Reforçada', description: 'Reduz drasticamente risco de abandono mecânico.', cost: 2700000, durationRaces: 2, requires: ['rel_1'], effects: { reliability: 8, braking: 3 } },
  // Strategy
  { id: 'str_1', department: 'strategy', tier: 1, name: 'Modelagem de Degradação', description: 'Janelas de parada mais precisas e menor perda térmica.', cost: 1200000, durationRaces: 1, effects: { tireWearControl: 5, energyEfficiency: 2 } },
  { id: 'str_2', department: 'strategy', tier: 2, name: 'Telemetria Preditiva em Nuvem', description: 'Otimização avançada de energia elétrica volta a volta.', cost: 2600000, durationRaces: 2, requires: ['str_1'], effects: { energyEfficiency: 6, tireWearControl: 4 } },
  // R&D
  { id: 'rd_1', department: 'rd', tier: 1, name: 'Correlação CFD / Pista', description: 'Melhora retorno de todas as áreas técnicas do carro.', cost: 2000000, durationRaces: 1, effects: { aero: 3, braking: 2, reliability: 2 } },
  { id: 'rd_2', department: 'rd', tier: 2, name: 'Gêmeo Digital de Corrida', description: 'Evolução transversal de chassi, freios e gestão de pneus.', cost: 4200000, durationRaces: 2, requires: ['rd_1'], effects: { aero: 4, highSpeedCornering: 3, tireWearControl: 4, energyEfficiency: 4 } },
];

export const AVAILABLE_STAFF: StaffMember[] = [
  { id: 'stf_e1', role: 'chief_engineer', name: 'Henrique Moreira', nationality: 'Brasil', rating: 79, salary: 180000, bonusDesc: '+4% eficiência de P&D' },
  { id: 'stf_e2', role: 'chief_engineer', name: 'Claire Bennett', nationality: 'Reino Unido', rating: 89, salary: 340000, bonusDesc: '+9% eficiência de P&D' },
  { id: 'stf_a1', role: 'aero_lead', name: 'Matteo Conti', nationality: 'Itália', rating: 83, salary: 260000, bonusDesc: '+2 Aero em cada atualização' },
  { id: 'stf_a2', role: 'aero_lead', name: 'Kenji Sato', nationality: 'Japão', rating: 91, salary: 420000, bonusDesc: '+4 Aero e Curvas Rápidas' },
  { id: 'stf_s1', role: 'race_strategist', name: 'Nora Lindholm', nationality: 'Finlândia', rating: 81, salary: 190000, bonusDesc: 'Análise climática aprimorada' },
  { id: 'stf_s2', role: 'race_strategist', name: 'Tomasz Nowak', nationality: 'Polônia', rating: 90, salary: 330000, bonusDesc: 'Gestão otimizada de pneus' },
  { id: 'stf_p1', role: 'pit_chief', name: 'Carlos Vega', nationality: 'Espanha', rating: 82, salary: 200000, bonusDesc: '-0,3s por parada nos boxes' },
  { id: 'stf_p2', role: 'pit_chief', name: 'Stefan Keller', nationality: 'Suíça', rating: 92, salary: 380000, bonusDesc: '-0,6s por parada e menos erros' },
];

export const SPONSOR_POOL: SponsorOffer[] = [
  { id: 'sp_nordik', name: 'Nordik Telecom', sector: 'Telecomunicações', tier: 'title', accentColor: '#38BDF8', perRaceBase: 1150000, signingBonus: 2500000, objectiveLabel: 'Terminar no Top 6', objectiveType: 'top_6', objectiveBonus: 650000, durationRaces: 6, minReputation: 25 },
  { id: 'sp_kronos', name: 'Kronos Horology', sector: 'Relojoaria', tier: 'title', accentColor: '#EAB308', perRaceBase: 1450000, signingBonus: 3200000, objectiveLabel: 'Conquistar Pódio', objectiveType: 'podium', objectiveBonus: 1100000, durationRaces: 6, minReputation: 50 },
  { id: 'sp_vortex', name: 'Vortex Energy', sector: 'Energéticos', tier: 'major', accentColor: '#E11D2E', perRaceBase: 720000, signingBonus: 1400000, objectiveLabel: 'Terminar no Top 10', objectiveType: 'top_10', objectiveBonus: 380000, durationRaces: 5, minReputation: 15 },
  { id: 'sp_solara', name: 'Solara Cloud', sector: 'Tecnologia', tier: 'major', accentColor: '#6366F1', perRaceBase: 860000, signingBonus: 1800000, objectiveLabel: 'Dois carros nos pontos', objectiveType: 'points_finish_both', objectiveBonus: 720000, durationRaces: 5, minReputation: 38 },
  { id: 'sp_aether', name: 'Aether Aviação', sector: 'Aviação Privada', tier: 'partner', accentColor: '#9CA3AF', perRaceBase: 460000, signingBonus: 900000, objectiveLabel: 'Terminar no Top 10', objectiveType: 'top_10', objectiveBonus: 260000, durationRaces: 4, minReputation: 10 },
  { id: 'sp_titan', name: 'Titan Combustíveis', sector: 'Energia', tier: 'title', accentColor: '#F97316', perRaceBase: 1750000, signingBonus: 4000000, objectiveLabel: 'Vencer a corrida', objectiveType: 'win', objectiveBonus: 1800000, durationRaces: 6, minReputation: 70 },
  { id: 'sp_veloce', name: 'Veloce Carbon', sector: 'Compostos', tier: 'partner', accentColor: '#10B981', perRaceBase: 510000, signingBonus: 1050000, objectiveLabel: 'Terminar no Top 10', objectiveType: 'top_10', objectiveBonus: 290000, durationRaces: 4, minReputation: 12 },
  { id: 'sp_orion', name: 'Banco Orion', sector: 'Finanças', tier: 'major', accentColor: '#14B8A6', perRaceBase: 940000, signingBonus: 2100000, objectiveLabel: 'Terminar no Top 6', objectiveType: 'top_6', objectiveBonus: 580000, durationRaces: 5, minReputation: 45 },
];

export const EVENT_POOL: GameEvent[] = [
  {
    id: 'evt_sponsor_risk',
    category: 'sponsor',
    title: 'Proposta de Patrocínio Relâmpago',
    description: 'Um consórcio internacional oferece aporte imediato para financiar atualizações antes da próxima etapa, mas cobra presença constante no Top 8.',
    choices: [
      { id: 'accept', label: 'Aceitar o contrato integral', hint: '+R$ 16,0M · Expectativa alta', budgetDelta: 3200000, boardDelta: 5, reputationDelta: 4, newsHeadline: 'Novo aporte multimilionário reforça a escuderia', newsBody: 'A diretoria fechou acordo agressivo que financia o pacote técnico, elevando a cobrança por resultados.', outcomeText: 'Caixa reforçado com sucesso e confiança da diretoria elevada.' },
      { id: 'negotiate', label: 'Negociar metas mais flexíveis', hint: '+R$ 9,0M · Risco controlado', budgetDelta: 1800000, reputationDelta: 2, newsHeadline: 'Escuderia assina parceria comercial estratégica', newsBody: 'Com termos equilibrados, a equipe garantiu estabilidade financeira para seguir o plano de P&D.', outcomeText: 'Acordo seguro assinado.' },
      { id: 'decline', label: 'Recusar e preservar autonomia', hint: '+5 Reputação · +6 Fãs', reputationDelta: 5, fanbaseDelta: 6, newsHeadline: 'Equipe rejeita proposta milionária por independência', newsBody: 'A postura firme repercutiu bem entre os torcedores e no paddock.', outcomeText: 'Reputação +5 e base de fãs ampliada.' },
    ],
  },
  {
    id: 'evt_aero_breakthrough',
    category: 'engineer',
    title: 'Descoberta no Túnel de Vento',
    description: 'A equipe de aerodinâmica descobriu uma interpretação ousada da asa dianteira ativa 2026 que pode render ganho imediato de desempenho.',
    choices: [
      { id: 'fast_track', label: 'Fabricar em regime de urgência', hint: 'Custo alto · +4 Aero · +2 Curvas Rápidas', budgetDelta: -1600000, carBoost: { aero: 4, highSpeedCornering: 2 }, newsHeadline: 'Atualização surpresa promete transformar o carro', newsBody: 'A fábrica operou em turno extra para estrear o novo conceito já na próxima corrida.', outcomeText: 'Pacote instalado! +4 Aero e +2 Curvas Rápidas.' },
      { id: 'validate', label: 'Validar primeiro no simulador', hint: 'Custo moderado · +2 Aero · +2 Confiabilidade', budgetDelta: -700000, carBoost: { aero: 2, reliability: 2 }, newsHeadline: 'Equipe aposta em evolução técnica gradual', newsBody: 'Os engenheiros garantiram correlação total antes de levar o pacote completo à pista.', outcomeText: 'Validação concluída: +2 Aero e +2 Confiabilidade.' },
      { id: 'save_budget', label: 'Guardar para o próximo ciclo', hint: 'Economia · +6 Confiança Diretoria', budgetDelta: 500000, boardDelta: 6, newsHeadline: 'Visão de longo prazo guia planejamento da fábrica', newsBody: 'Recursos preservados para reforçar o carro nas etapas decisivas.', outcomeText: 'Caixa preservado e diretoria satisfeita.' },
    ],
  },
  {
    id: 'evt_driver_tension',
    category: 'driver',
    title: 'Atrito Entre os Pilotos',
    description: 'Os dois pilotos divergiram sobre a prioridade de vácuo na classificação e o clima ficou tenso dentro da garagem.',
    choices: [
      { id: 'mediation', label: 'Reunião fechada de alinhamento', hint: '+10 Moral · +3 Reputação', moraleDelta: 10, reputationDelta: 3, newsHeadline: 'Chefe de equipe apazigua ambiente na garagem', newsBody: 'Conversa franca reforçou o compromisso coletivo dos titulares.', outcomeText: 'Clima restaurado: +10 moral para ambos.' },
      { id: 'media_spin', label: 'Capitalizar a rivalidade na mídia', hint: '+8 Fãs · -4 Moral · Bônus comercial', fanbaseDelta: 8, moraleDelta: -4, budgetDelta: 600000, newsHeadline: 'Rivalidade interna dispara audiência', newsBody: 'O aumento de exposição gerou receita extra de licenciamento, mas manteve a tensão alta.', outcomeText: 'Receita comercial ampliada, porém moral caiu.' },
      { id: 'strict_order', label: 'Impor ordens rígidas de equipe', hint: '+5 Diretoria · -8 Moral', boardDelta: 5, moraleDelta: -8, newsHeadline: 'Hierarquia firme estabelecida no muro dos boxes', newsBody: 'O chefe deixou claro que os construtores têm prioridade absoluta.', outcomeText: 'Diretoria aprovou, pilotos insatisfeitos.' },
    ],
  },
  {
    id: 'evt_rival_poach',
    category: 'rivalry',
    title: 'Assédio de Equipe Rival',
    description: 'Uma escuderia rival tentou contratar engenheiros estratégicos da sua fábrica oferecendo bônus elevados.',
    choices: [
      { id: 'counter', label: 'Cobrir oferta com retenção', hint: '+4 Confiabilidade · +6 Moral', budgetDelta: -950000, carBoost: { reliability: 4 }, moraleDelta: 6, newsHeadline: 'Núcleo técnico mantido após investida rival', newsBody: 'Bônus de retenção garantiu continuidade do projeto principal.', outcomeText: 'Engenheiros mantidos! +4 Confiabilidade.' },
      { id: 'promote', label: 'Promover jovens engenheiros internos', hint: '+2 Aero · -2 Confiabilidade · Economia', budgetDelta: 200000, carBoost: { reliability: -2, aero: 2 }, reputationDelta: 5, newsHeadline: 'Nova geração assume protagonismo técnico', newsBody: 'Ideias ousadas compensam parte da perda de experiência imediata.', outcomeText: '+2 Aero, -2 Confiabilidade e folha menor.' },
    ],
  },
];

export const DEPARTMENT_LABELS: Record<string, string> = {
  aero: 'Aerodinâmica',
  powertrain: 'Unidade de Potência',
  chassis: 'Chassi',
  suspension: 'Suspensão',
  vehicle_dynamics: 'Dinâmica Veicular',
  reliability: 'Confiabilidade',
  strategy: 'Estratégia',
  rd: 'Pesquisa & P&D',
};

export const CAR_STAT_LABELS: Record<keyof Team['car'], string> = {
  topSpeed: 'Velocidade Máxima',
  aero: 'Aerodinâmica',
  lowSpeedCornering: 'Curvas Lentas',
  highSpeedCornering: 'Curvas Rápidas',
  acceleration: 'Aceleração',
  braking: 'Frenagem',
  reliability: 'Confiabilidade',
  energyEfficiency: 'Eficiência Energética',
  tireWearControl: 'Controle de Pneus',
};

// Re-export helper for creating fictional rival teams / defaults
export const RIVAL_TEAMS_TEMPLATE = REAL_TEAMS_2026;
export const createInitialDrivers = createInitialDrivers2026;
