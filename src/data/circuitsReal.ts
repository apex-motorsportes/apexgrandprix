import { Circuit } from '../types/game';

export type CircuitBiome = 'classic' | 'forest' | 'urban' | 'desert' | 'coastal' | 'alpine';

export interface CircuitRealMeta {
  id: string;
  biome: CircuitBiome;
  direction: 'Horário' | 'Anti-horário';
  coordinates: string;
  elevationRangeM: number; // max - min real elevation approx (m)
  validationStatus: 'referencia' | 'verificado' | 'aproximado';
  sectors: [number, number]; // normalized progress cutoffs [S1 end, S2 end]
  activeAeroZones: [number, number][]; // normalized progress ranges for straight mode
  namedCorners: { name: string; progress: number; speed: 'Alta' | 'Média' | 'Baixa' }[];
  // Authentic recognizable control polyline [x (0..1000), y (0..600), elev (0..1 relative)]
  realControlPoints?: [number, number, number][];
}

// High-fidelity recognizable layouts for flagship circuits + biome/elevation profiles for all 24
export const CIRCUIT_REAL_META: Record<string, CircuitRealMeta> = {
  interlagos: {
    id: 'interlagos',
    biome: 'urban',
    direction: 'Anti-horário',
    coordinates: '23°42′13″S 46°41′59″W',
    elevationRangeM: 43,
    validationStatus: 'referencia',
    sectors: [0.3, 0.66],
    activeAeroZones: [[0.02, 0.16], [0.22, 0.34], [0.82, 0.98]],
    namedCorners: [
      { name: 'S do Senna', progress: 0.16, speed: 'Baixa' },
      { name: 'Curva do Sol', progress: 0.24, speed: 'Média' },
      { name: 'Descida do Lago', progress: 0.35, speed: 'Alta' },
      { name: 'Ferradura', progress: 0.44, speed: 'Média' },
      { name: 'Laranjinha', progress: 0.51, speed: 'Baixa' },
      { name: 'Pinheirinho', progress: 0.59, speed: 'Baixa' },
      { name: 'Bico de Pato', progress: 0.66, speed: 'Baixa' },
      { name: 'Mergulho', progress: 0.72, speed: 'Média' },
      { name: 'Junção', progress: 0.8, speed: 'Baixa' },
      { name: 'Subida dos Boxes', progress: 0.92, speed: 'Alta' },
    ],
    // Recognizable Interlagos contour (long main straight -> Senna S -> Reta Oposta -> tight infield -> Junção -> climb)
    realControlPoints: [
      [270, 485, 0.82], [585, 495, 0.92], [805, 470, 0.78], [845, 415, 0.52],
      [785, 370, 0.36], [730, 395, 0.28], [670, 355, 0.32], [440, 290, 0.22],
      [210, 240, 0.14], [140, 175, 0.1], [235, 118, 0.22], [420, 145, 0.36],
      [530, 225, 0.44], [460, 295, 0.52], [350, 250, 0.42], [250, 295, 0.32],
      [285, 375, 0.26], [195, 420, 0.18], [135, 395, 0.32], [145, 455, 0.58],
    ],
  },
  monza: {
    id: 'monza',
    biome: 'forest',
    direction: 'Horário',
    coordinates: '45°37′14″N 09°17′22″E',
    elevationRangeM: 13,
    validationStatus: 'referencia',
    sectors: [0.33, 0.68],
    activeAeroZones: [[0.01, 0.18], [0.24, 0.36], [0.58, 0.76]],
    namedCorners: [
      { name: 'Variante del Rettifilo', progress: 0.19, speed: 'Baixa' },
      { name: 'Curva Grande (Biassono)', progress: 0.28, speed: 'Alta' },
      { name: 'Variante della Roggia', progress: 0.39, speed: 'Baixa' },
      { name: 'Curva di Lesmo 1', progress: 0.47, speed: 'Média' },
      { name: 'Curva di Lesmo 2', progress: 0.53, speed: 'Média' },
      { name: 'Variante Ascari', progress: 0.69, speed: 'Alta' },
      { name: 'Curva Alboreto (Parabolica)', progress: 0.88, speed: 'Alta' },
    ],
    realControlPoints: [
      [210, 485, 0.18], [670, 485, 0.22], [755, 480, 0.2], [785, 445, 0.22],
      [855, 360, 0.28], [860, 215, 0.34], [790, 145, 0.38], [685, 130, 0.35],
      [635, 175, 0.3], [520, 155, 0.26], [390, 190, 0.22], [295, 165, 0.24],
      [185, 145, 0.2], [118, 225, 0.16], [128, 375, 0.15], [160, 465, 0.17],
    ],
  },
  monaco: {
    id: 'monaco',
    biome: 'coastal',
    direction: 'Horário',
    coordinates: '43°44′05″N 07°25′14″E',
    elevationRangeM: 42,
    validationStatus: 'referencia',
    sectors: [0.3, 0.68],
    activeAeroZones: [[0.01, 0.1]],
    namedCorners: [
      { name: 'Sainte Dévote', progress: 0.1, speed: 'Baixa' },
      { name: 'Casino Square', progress: 0.24, speed: 'Média' },
      { name: 'Grand Hotel Hairpin', progress: 0.38, speed: 'Baixa' },
      { name: 'Túnel', progress: 0.5, speed: 'Alta' },
      { name: 'Nouvelle Chicane', progress: 0.61, speed: 'Baixa' },
      { name: 'Tabac', progress: 0.68, speed: 'Média' },
      { name: 'Piscina', progress: 0.78, speed: 'Média' },
      { name: 'La Rascasse', progress: 0.89, speed: 'Baixa' },
    ],
    realControlPoints: [
      [185, 460, 0.15], [470, 465, 0.16], [625, 445, 0.22], [750, 390, 0.48],
      [845, 290, 0.72], [870, 195, 0.88], [800, 130, 0.75], [705, 165, 0.52],
      [660, 235, 0.32], [585, 195, 0.22], [450, 155, 0.12], [320, 160, 0.1],
      [255, 225, 0.1], [295, 305, 0.1], [205, 325, 0.12], [135, 295, 0.14],
      [120, 395, 0.15], [145, 445, 0.15],
    ],
  },
  spa: {
    id: 'spa',
    biome: 'alpine',
    direction: 'Horário',
    coordinates: '50°26′14″N 05°58′17″E',
    elevationRangeM: 102,
    validationStatus: 'referencia',
    sectors: [0.3, 0.74],
    activeAeroZones: [[0.14, 0.3], [0.85, 0.98]],
    namedCorners: [
      { name: 'La Source', progress: 0.06, speed: 'Baixa' },
      { name: 'Eau Rouge / Raidillon', progress: 0.15, speed: 'Alta' },
      { name: 'Les Combes', progress: 0.33, speed: 'Média' },
      { name: 'Rivage', progress: 0.43, speed: 'Baixa' },
      { name: 'Pouhon', progress: 0.55, speed: 'Alta' },
      { name: 'Stavelot', progress: 0.69, speed: 'Média' },
      { name: 'Blanchimont', progress: 0.84, speed: 'Alta' },
      { name: 'Bus Stop Chicane', progress: 0.93, speed: 'Baixa' },
    ],
    realControlPoints: [
      [165, 455, 0.26], [350, 480, 0.2], [460, 470, 0.08], [585, 420, 0.56],
      [795, 355, 0.78], [875, 260, 0.92], [810, 145, 0.86], [685, 130, 0.72],
      [620, 215, 0.55], [515, 200, 0.42], [435, 125, 0.48], [305, 140, 0.36],
      [215, 225, 0.28], [135, 295, 0.22], [115, 395, 0.24], [140, 445, 0.25],
    ],
  },
  silverstone: {
    id: 'silverstone',
    biome: 'classic',
    direction: 'Horário',
    coordinates: '52°04′43″N 01°01′01″W',
    elevationRangeM: 12,
    validationStatus: 'referencia',
    sectors: [0.29, 0.7],
    activeAeroZones: [[0.14, 0.28], [0.58, 0.73]],
    namedCorners: [
      { name: 'Abbey', progress: 0.06, speed: 'Alta' },
      { name: 'Village / The Loop', progress: 0.14, speed: 'Baixa' },
      { name: 'Brooklands / Luffield', progress: 0.29, speed: 'Média' },
      { name: 'Copse', progress: 0.42, speed: 'Alta' },
      { name: 'Maggotts / Becketts', progress: 0.53, speed: 'Alta' },
      { name: 'Stowe', progress: 0.74, speed: 'Alta' },
      { name: 'Club', progress: 0.92, speed: 'Baixa' },
    ],
    realControlPoints: [
      [215, 485, 0.18], [520, 490, 0.2], [720, 445, 0.24], [810, 355, 0.22],
      [855, 240, 0.28], [765, 145, 0.3], [630, 130, 0.26], [565, 200, 0.22],
      [485, 130, 0.2], [405, 195, 0.18], [305, 155, 0.22], [175, 195, 0.24],
      [120, 295, 0.22], [165, 405, 0.2],
    ],
  },
  suzuka: {
    id: 'suzuka',
    biome: 'forest',
    direction: 'Horário',
    coordinates: '34°50′35″N 136°32′26″E',
    elevationRangeM: 40,
    validationStatus: 'referencia',
    sectors: [0.35, 0.71],
    activeAeroZones: [[0.01, 0.12], [0.76, 0.88]],
    namedCorners: [
      { name: 'Curva 1', progress: 0.08, speed: 'Alta' },
      { name: 'Esses', progress: 0.2, speed: 'Alta' },
      { name: 'Dunlop', progress: 0.3, speed: 'Alta' },
      { name: 'Degner 1 & 2', progress: 0.38, speed: 'Média' },
      { name: 'Hairpin', progress: 0.49, speed: 'Baixa' },
      { name: 'Spoon Curve', progress: 0.65, speed: 'Média' },
      { name: '130R', progress: 0.85, speed: 'Alta' },
      { name: 'Casio Triangle', progress: 0.92, speed: 'Baixa' },
    ],
    realControlPoints: [
      [175, 470, 0.35], [510, 475, 0.25], [720, 435, 0.18], [855, 345, 0.28],
      [810, 225, 0.45], [690, 265, 0.6], [620, 175, 0.52], [515, 120, 0.32],
      [395, 145, 0.2], [350, 255, 0.18], [260, 295, 0.24], [160, 225, 0.42],
      [118, 305, 0.58], [150, 405, 0.44],
    ],
  },
  melbourne: {
    id: 'melbourne', biome: 'coastal', direction: 'Horário', coordinates: '37°50′59″S 144°58′06″E', elevationRangeM: 5, validationStatus: 'verificado',
    sectors: [0.3, 0.65], activeAeroZones: [[0.01, 0.12], [0.46, 0.64]],
    namedCorners: [{ name: 'Curva 1', progress: 0.1, speed: 'Média' }, { name: 'Lakeside', progress: 0.52, speed: 'Alta' }, { name: 'Ascari', progress: 0.82, speed: 'Média' }],
  },
  shanghai: {
    id: 'shanghai', biome: 'urban', direction: 'Horário', coordinates: '31°20′20″N 121°13′11″E', elevationRangeM: 12, validationStatus: 'verificado',
    sectors: [0.32, 0.66], activeAeroZones: [[0.01, 0.12], [0.68, 0.86]],
    namedCorners: [{ name: 'Caracol (T1-3)', progress: 0.14, speed: 'Baixa' }, { name: 'Reta Traseira', progress: 0.76, speed: 'Alta' }, { name: 'Hairpin T14', progress: 0.88, speed: 'Baixa' }],
  },
  bahrain: {
    id: 'bahrain', biome: 'desert', direction: 'Horário', coordinates: '26°01′57″N 50°30′38″E', elevationRangeM: 18, validationStatus: 'verificado',
    sectors: [0.32, 0.67], activeAeroZones: [[0.01, 0.15], [0.22, 0.34], [0.76, 0.92]],
    namedCorners: [{ name: 'Curva 1', progress: 0.14, speed: 'Baixa' }, { name: 'Curva 10', progress: 0.55, speed: 'Baixa' }, { name: 'Curva 14', progress: 0.92, speed: 'Média' }],
  },
  jeddah: {
    id: 'jeddah', biome: 'coastal', direction: 'Anti-horário', coordinates: '21°37′55″N 39°06′16″E', elevationRangeM: 4, validationStatus: 'verificado',
    sectors: [0.34, 0.68], activeAeroZones: [[0.01, 0.12], [0.62, 0.82]],
    namedCorners: [{ name: 'Esses Rápidos', progress: 0.25, speed: 'Alta' }, { name: 'Curva 13 (Inclinada)', progress: 0.48, speed: 'Média' }, { name: 'Curva 27', progress: 0.9, speed: 'Baixa' }],
  },
  miami: {
    id: 'miami', biome: 'urban', direction: 'Anti-horário', coordinates: '25°57′29″N 80°14′20″W', elevationRangeM: 5, validationStatus: 'verificado',
    sectors: [0.31, 0.67], activeAeroZones: [[0.2, 0.34], [0.68, 0.85]],
    namedCorners: [{ name: 'Chicane T14-15', progress: 0.62, speed: 'Baixa' }, { name: 'Curva 17', progress: 0.86, speed: 'Baixa' }],
  },
  montreal: {
    id: 'montreal', biome: 'forest', direction: 'Horário', coordinates: '45°30′02″N 73°31′21″W', elevationRangeM: 6, validationStatus: 'verificado',
    sectors: [0.31, 0.66], activeAeroZones: [[0.65, 0.86]],
    namedCorners: [{ name: 'Senna Chicane', progress: 0.12, speed: 'Baixa' }, { name: 'Hairpin', progress: 0.63, speed: 'Baixa' }, { name: 'Muro dos Campeões', progress: 0.92, speed: 'Média' }],
  },
  barcelona: {
    id: 'barcelona', biome: 'classic', direction: 'Horário', coordinates: '41°34′12″N 02°15′40″E', elevationRangeM: 29, validationStatus: 'verificado',
    sectors: [0.31, 0.68], activeAeroZones: [[0.01, 0.18], [0.46, 0.56]],
    namedCorners: [{ name: 'Curva 3', progress: 0.24, speed: 'Alta' }, { name: 'Curva 9 (Campsa)', progress: 0.54, speed: 'Alta' }],
  },
  spielberg: {
    id: 'spielberg', biome: 'alpine', direction: 'Horário', coordinates: '47°13′11″N 14°45′53″E', elevationRangeM: 65, validationStatus: 'verificado',
    sectors: [0.3, 0.67], activeAeroZones: [[0.02, 0.15], [0.22, 0.38]],
    namedCorners: [{ name: 'Remus (T3)', progress: 0.34, speed: 'Baixa' }, { name: 'Rindt', progress: 0.86, speed: 'Alta' }],
  },
  hungaroring: {
    id: 'hungaroring', biome: 'classic', direction: 'Horário', coordinates: '47°34′56″N 19°15′04″E', elevationRangeM: 34, validationStatus: 'verificado',
    sectors: [0.33, 0.69], activeAeroZones: [[0.01, 0.16]],
    namedCorners: [{ name: 'Curva 1', progress: 0.14, speed: 'Baixa' }, { name: 'Chicane T6-7', progress: 0.48, speed: 'Baixa' }],
  },
  zandvoort: {
    id: 'zandvoort', biome: 'coastal', direction: 'Horário', coordinates: '52°23′20″N 04°32′27″E', elevationRangeM: 18, validationStatus: 'verificado',
    sectors: [0.32, 0.68], activeAeroZones: [[0.84, 0.98]],
    namedCorners: [{ name: 'Hugenholtz (Banking)', progress: 0.18, speed: 'Média' }, { name: 'Scheivlak', progress: 0.46, speed: 'Alta' }, { name: 'Luyendyk (Banking)', progress: 0.86, speed: 'Alta' }],
  },
  madring: {
    id: 'madring', biome: 'urban', direction: 'Horário', coordinates: '40°27′55″N 03°37′05″W', elevationRangeM: 22, validationStatus: 'aproximado',
    sectors: [0.32, 0.67], activeAeroZones: [[0.01, 0.14], [0.58, 0.72]],
    namedCorners: [{ name: 'Setor IFEMA', progress: 0.18, speed: 'Média' }, { name: 'La Monumental (Inclinada)', progress: 0.62, speed: 'Alta' }],
  },
  baku: {
    id: 'baku', biome: 'urban', direction: 'Anti-horário', coordinates: '40°22′21″N 49°51′12″E', elevationRangeM: 26, validationStatus: 'verificado',
    sectors: [0.31, 0.66], activeAeroZones: [[0.76, 0.98]],
    namedCorners: [{ name: 'Curva do Castelo (T8)', progress: 0.48, speed: 'Baixa' }, { name: 'Reta da Orla', progress: 0.86, speed: 'Alta' }],
  },
  singapore: {
    id: 'singapore', biome: 'urban', direction: 'Anti-horário', coordinates: '01°17′29″N 103°51′50″E', elevationRangeM: 5, validationStatus: 'verificado',
    sectors: [0.32, 0.67], activeAeroZones: [[0.01, 0.1]],
    namedCorners: [{ name: 'Anderson Bridge', progress: 0.56, speed: 'Média' }, { name: 'Curva 16', progress: 0.84, speed: 'Baixa' }],
  },
  cota: {
    id: 'cota', biome: 'classic', direction: 'Anti-horário', coordinates: '30°07′58″N 97°38′28″W', elevationRangeM: 41, validationStatus: 'verificado',
    sectors: [0.33, 0.68], activeAeroZones: [[0.46, 0.62]],
    namedCorners: [{ name: 'Curva 1 (Subida)', progress: 0.1, speed: 'Baixa' }, { name: 'Esses', progress: 0.24, speed: 'Alta' }, { name: 'Curva 12', progress: 0.62, speed: 'Baixa' }],
  },
  mexico: {
    id: 'mexico', biome: 'urban', direction: 'Horário', coordinates: '19°24′22″N 99°05′33″W', elevationRangeM: 4, validationStatus: 'verificado',
    sectors: [0.33, 0.68], activeAeroZones: [[0.01, 0.18], [0.22, 0.34]],
    namedCorners: [{ name: 'Foro Sol (Estádio)', progress: 0.84, speed: 'Baixa' }],
  },
  lasvegas: {
    id: 'lasvegas', biome: 'desert', direction: 'Anti-horário', coordinates: '36°06′53″N 115°09′40″W', elevationRangeM: 6, validationStatus: 'verificado',
    sectors: [0.32, 0.66], activeAeroZones: [[0.46, 0.72]],
    namedCorners: [{ name: 'Las Vegas Strip', progress: 0.6, speed: 'Alta' }, { name: 'Sphere Sector', progress: 0.28, speed: 'Média' }],
  },
  lusail: {
    id: 'lusail', biome: 'desert', direction: 'Horário', coordinates: '25°29′24″N 51°27′15″E', elevationRangeM: 6, validationStatus: 'verificado',
    sectors: [0.33, 0.68], activeAeroZones: [[0.01, 0.16]],
    namedCorners: [{ name: 'Curvas 12-14 (Tripla)', progress: 0.74, speed: 'Alta' }],
  },
  yasmarina: {
    id: 'yasmarina', biome: 'desert', direction: 'Anti-horário', coordinates: '24°28′02″N 54°36′11″E', elevationRangeM: 11, validationStatus: 'verificado',
    sectors: [0.32, 0.66], activeAeroZones: [[0.34, 0.5]],
    namedCorners: [{ name: 'Hairpin T5', progress: 0.3, speed: 'Baixa' }, { name: 'Hotel Sector', progress: 0.82, speed: 'Baixa' }],
  },
};

export function getCircuitRealMeta(circuitId: string): CircuitRealMeta {
  return (
    CIRCUIT_REAL_META[circuitId] || {
      id: circuitId,
      biome: 'classic',
      direction: 'Horário',
      coordinates: '—',
      elevationRangeM: 12,
      validationStatus: 'aproximado',
      sectors: [0.33, 0.66],
      activeAeroZones: [[0.02, 0.18]],
      namedCorners: [],
    }
  );
}

/**
 * Returns the unified high-resolution elevated spline points for both
 * the 3D live circuit engine AND the 2D telemetry map/simulation.
 */
export function getElevatedCircuitPoints(circuit: Circuit): { x: number; y: number; z: number }[] {
  const meta = getCircuitRealMeta(circuit.id);
  if (meta.realControlPoints && meta.realControlPoints.length >= 6) {
    const ctrl = meta.realControlPoints;
    const n = ctrl.length;
    const pts: { x: number; y: number; z: number }[] = [];
    const samples = 8;
    for (let i = 0; i < n; i++) {
      const p0 = ctrl[(i - 1 + n) % n];
      const p1 = ctrl[i];
      const p2 = ctrl[(i + 1) % n];
      const p3 = ctrl[(i + 2) % n];
      for (let s = 0; s < samples; s++) {
        const t = s / samples;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        const z = 0.5 * (2 * p1[2] + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3);
        pts.push({ x, y, z: Math.max(0, Math.min(1, z)) });
      }
    }
    return pts;
  }
  // Fallback: enrich existing circuit points with smooth topographic elevation wave
  return circuit.points.map((p, idx) => {
    const t = idx / Math.max(1, circuit.points.length);
    const wave = 0.5 + 0.35 * Math.sin(t * Math.PI * 2) + 0.15 * Math.sin(t * Math.PI * 4);
    return { x: p.x, y: p.y, z: wave * (meta.elevationRangeM / 100) };
  });
}

export const BIOME_LABELS: Record<CircuitBiome, string> = {
  classic: 'Autódromo Clássico',
  forest: 'Parque / Floresta',
  urban: 'Circuito Urbano',
  desert: 'Deserto / Noturno',
  coastal: 'Litoral / Marina',
  alpine: 'Montanha / Floresta Alpina',
};
