import { POINTS_SCALE } from '../data/universe';
import {
  CarSetup,
  Circuit,
  Driver,
  DriverStrategyPlan,
  LiveCarState,
  QualiEntry,
  RaceCarResult,
  RaceSessionState,
  RadioMessage,
  SaveState,
  Team,
  TireCompound,
  WeatherCondition,
} from '../types/game';

export const TIRE_INFO: Record<
  TireCompound,
  { label: string; short: string; color: string; paceDelta: number; wearRate: number; wetPerf: number }
> = {
  soft: { label: 'Macio', short: 'M', color: '#E11D2E', paceDelta: -0.95, wearRate: 1.48, wetPerf: 0.42 },
  medium: { label: 'Médio', short: 'D', color: '#EAB308', paceDelta: -0.35, wearRate: 1.0, wetPerf: 0.46 },
  hard: { label: 'Duro', short: 'R', color: '#F3F4F6', paceDelta: 0.35, wearRate: 0.68, wetPerf: 0.48 },
  inter: { label: 'Intermediário', short: 'I', color: '#22C55E', paceDelta: 1.45, wearRate: 1.05, wetPerf: 0.94 },
  wet: { label: 'Chuva', short: 'W', color: '#38BDF8', paceDelta: 3.1, wearRate: 0.9, wetPerf: 1.08 },
};

// Deterministic seeded PRNG (Mulberry32)
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatLapTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function formatGap(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0.01) return 'LÍDER';
  if (sec < 60) return `+${sec.toFixed(1)}s`;
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(1);
  return `+${m}m${s}s`;
}

export function getWeatherLabel(w: WeatherCondition): string {
  switch (w) {
    case 'dry': return 'Seco';
    case 'cloudy': return 'Nublado';
    case 'damp': return 'Úmido';
    case 'rain': return 'Chuva';
  }
}

export function computeIdealSetup(circuit: Circuit): CarSetup {
  const c = circuit.characteristics;
  return {
    frontWing: Math.round(3 + c.aeroWeight * 14 + c.lowCornerWeight * 4),
    rearWing: Math.round(2 + c.aeroWeight * 15 + c.highCornerWeight * 5),
    suspension: Math.round(4 + c.highCornerWeight * 12),
    gearRatio: Math.round(3 + c.straightWeight * 14),
    cooling: Math.round(4 + c.tireWearFactor * 3),
  };
}

export function evaluateSetupDelta(setup: CarSetup, circuit: Circuit): {
  confidence: number;
  timePenaltySec: number;
  diagnosis: string;
} {
  const ideal = computeIdealSetup(circuit);
  const diff =
    Math.abs(setup.frontWing - ideal.frontWing) +
    Math.abs(setup.rearWing - ideal.rearWing) +
    Math.abs(setup.suspension - ideal.suspension) +
    Math.abs(setup.gearRatio - ideal.gearRatio) +
    Math.abs(setup.cooling - ideal.cooling);

  const confidence = Math.max(35, Math.min(100, Math.round(100 - diff * 3.1)));
  const timePenaltySec = diff * 0.06;

  let diagnosis = 'Equilíbrio ideal! O carro responde com precisão nas curvas e retas.';
  if (setup.frontWing - ideal.frontWing >= 2) {
    diagnosis = 'Frente muito arisca (sobresterço na saída de curva). Considere reduzir levemente a asa dianteira.';
  } else if (ideal.frontWing - setup.frontWing >= 2) {
    diagnosis = 'Tendência de substerço no ápice. Aumente a asa dianteira para ganhar rotação.';
  } else if (Math.abs(setup.gearRatio - ideal.gearRatio) >= 2) {
    diagnosis =
      setup.gearRatio > ideal.gearRatio
        ? 'Relações muito longas prejudicam retomada nas saídas lentas.'
        : 'Relações curtas demais limitam a velocidade final no Modo Reta.';
  } else if (Math.abs(setup.suspension - ideal.suspension) >= 2) {
    diagnosis = 'Suspensão fora da janela ideal para as zebras e cargas laterais deste circuito.';
  }

  return { confidence, timePenaltySec, diagnosis };
}

export function simulatePracticeStint(
  state: SaveState,
  circuit: Circuit,
  driver: Driver,
  team: Team,
  setup: CarSetup,
  compound: TireCompound
): { lapTimeSec: number; confidence: number; feedback: string } {
  const evalSetup = evaluateSetupDelta(setup, circuit);
  const rng = createRng(state.season * 1000 + state.currentRound * 97 + driver.number * 13);
  const carScore = computeEffectiveCarScore(team, circuit);
  const drvScore = (driver.stats.racePace * 0.5 + driver.stats.technicalFeedback * 0.3 + driver.stats.adaptability * 0.2) / 100;
  const lapTimeSec =
    circuit.baseLapTimeSec +
    (1 - carScore) * 4.2 +
    (1 - drvScore) * 2.4 +
    TIRE_INFO[compound].paceDelta +
    evalSetup.timePenaltySec +
    (rng() - 0.5) * 0.45;

  return {
    lapTimeSec: Math.round(lapTimeSec * 1000) / 1000,
    confidence: evalSetup.confidence,
    feedback: evalSetup.diagnosis,
  };
}

function computeEffectiveCarScore(team: Team, circuit: Circuit): number {
  const c = circuit.characteristics;
  const weighted =
    team.car.topSpeed * c.straightWeight +
    team.car.aero * c.aeroWeight +
    team.car.lowSpeedCornering * c.lowCornerWeight +
    team.car.highSpeedCornering * c.highCornerWeight +
    team.car.braking * c.brakingWeight;
  return Math.max(0.55, Math.min(1.02, weighted / 95));
}

function computeBaseLapForDriver(
  driver: Driver,
  team: Team,
  circuit: Circuit,
  weather: WeatherCondition,
  mode: 'quali' | 'race',
  setupBonus = 0
): number {
  const carScore = computeEffectiveCarScore(team, circuit);
  const drvSkill =
    mode === 'quali'
      ? (driver.stats.qualifying * 0.65 + driver.stats.racecraft * 0.15 + driver.stats.adaptability * 0.2) / 100
      : (driver.stats.racePace * 0.58 + driver.stats.consistency * 0.22 + driver.stats.tireManagement * 0.2) / 100;
  const wetMod =
    weather === 'rain' || weather === 'damp'
      ? (1 - driver.stats.wetWeather / 100) * (weather === 'rain' ? 1.8 : 0.85)
      : 0;
  const moraleBonus = ((driver.morale - 70) / 100) * 0.22;
  return (
    circuit.baseLapTimeSec +
    (1 - carScore) * 4.9 +
    (1 - drvSkill) * 2.7 +
    wetMod -
    moraleBonus -
    setupBonus
  );
}

export function createInitialRaceSession(state: SaveState, roundNum: number): RaceSessionState {
  const round = state.calendar[Math.max(0, roundNum - 1)];
  const circuit = state.circuits.find((c) => c.id === round.circuitId) || state.circuits[0];
  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId) || state.teams[0];
  const playerDrivers = state.drivers.filter((d) => d.contract?.teamId === playerTeam.id);

  const setup: Record<string, CarSetup> = {};
  const setupConfidence: Record<string, number> = {};
  const practiceFeedback: Record<string, string> = {};
  playerDrivers.forEach((d) => {
    setup[d.id] = { frontWing: 5, rearWing: 5, suspension: 5, gearRatio: 5, cooling: 5 };
    setupConfidence[d.id] = 62;
    practiceFeedback[d.id] = 'Ajuste base pronto. Execute uma volta de treino para diagnóstico.';
  });

  const entries: QualiEntry[] = [];
  for (const team of state.teams) {
    for (const dId of team.driverIds) {
      if (!dId) continue;
      entries.push({
        driverId: dId,
        teamId: team.id,
        bestTime: 0,
        compound: round.weatherForecast === 'rain' ? 'wet' : round.weatherForecast === 'damp' ? 'inter' : 'soft',
        released: false,
      });
    }
  }

  return {
    round: roundNum,
    circuitId: circuit.id,
    seed: state.season * 10000 + roundNum * 131 + Math.floor(Math.random() * 999),
    phase: 'briefing',
    practiceCompleted: false,
    setup,
    setupConfidence,
    practiceFeedback,
    qualiStage: 'Q1',
    qualifyingResults: entries,
    weather: round.weatherForecast,
    trackTempC: round.weatherForecast === 'rain' ? 21 : round.weatherForecast === 'damp' ? 26 : 36,
    rainIntensity: round.weatherForecast === 'rain' ? 0.78 : round.weatherForecast === 'damp' ? 0.38 : 0,
    weatherTarget: round.weatherForecast,
    safetyCarLaps: 0,
    currentLap: 1,
    totalLaps: circuit.simLaps,
    elapsedSec: 0,
    speedMultiplier: 1,
    paused: false,
    cameraMode: 'overview',
    cars: [],
    radioLog: [],
    eventsLog: [],
    selectedDriverId: playerDrivers[0]?.id || null,
    positionHistory: {},
    lastProcessedLap: 0,
    nextWeatherShiftLap: Math.max(5, Math.floor(circuit.simLaps * 0.42)),
  };
}

// Official 2026 Qualifying: Q1 (all -> 16), Q2 (16 -> 10), Q3 (top 10 pole)
export function runQualifyingStage(
  state: SaveState,
  session: RaceSessionState,
  playerCompounds: Record<string, TireCompound>
): RaceSessionState {
  const circuit = state.circuits.find((c) => c.id === session.circuitId) || state.circuits[0];
  const stage = session.qualiStage;
  if (stage === 'DONE') return session;

  const rng = createRng(session.seed + (stage === 'Q1' ? 11 : stage === 'Q2' ? 29 : 53));
  const stageBonus = stage === 'Q3' ? -0.42 : stage === 'Q2' ? -0.2 : 0;

  const updated = session.qualifyingResults.map((entry) => {
    if (entry.eliminatedIn) return entry;
    const driver = state.drivers.find((d) => d.id === entry.driverId);
    const team = state.teams.find((t) => t.id === entry.teamId);
    if (!driver || !team) return entry;

    const compound =
      team.id === state.playerTeamId
        ? playerCompounds[driver.id] || entry.compound
        : session.weather === 'rain'
        ? 'wet'
        : session.weather === 'damp'
        ? 'inter'
        : 'soft';

    const setupBonus =
      team.id === state.playerTeamId
        ? ((session.setupConfidence[driver.id] || 60) - 65) * 0.012
        : 0.08;

    const base = computeBaseLapForDriver(driver, team, circuit, session.weather, 'quali', setupBonus);
    const tireDelta = TIRE_INFO[compound].paceDelta;
    const weatherPenalty =
      session.weather === 'rain' ? (compound === 'wet' ? 6.2 : compound === 'inter' ? 8.1 : 18) :
      session.weather === 'damp' ? (compound === 'inter' ? 2.8 : 7.5) : 0;
    const traffic = rng() * 0.45;
    const lapTime = Math.round((base + tireDelta + weatherPenalty + stageBonus + traffic) * 1000) / 1000;

    return {
      ...entry,
      compound,
      released: true,
      q1Time: stage === 'Q1' ? lapTime : entry.q1Time,
      q2Time: stage === 'Q2' ? lapTime : entry.q2Time,
      q3Time: stage === 'Q3' ? lapTime : entry.q3Time,
      bestTime: lapTime,
    };
  });

  // Sort active entries for elimination
  const active = updated
    .filter((e) => !e.eliminatedIn)
    .sort((a, b) => a.bestTime - b.bestTime);

  const elimCut = stage === 'Q1' ? 16 : stage === 'Q2' ? 10 : 99;
  const elimIds = new Set(active.slice(elimCut).map((e) => e.driverId));

  const marked = updated.map((e) =>
    elimIds.has(e.driverId) ? { ...e, eliminatedIn: stage as 'Q1' | 'Q2' } : e
  );

  // Order final grid: Q3 (or active) first, then Q2 elim by q2Time, then Q1 elim by q1Time
  const finalSorted = [...marked].sort((a, b) => {
    const rank = (e: QualiEntry) => (e.eliminatedIn === 'Q1' ? 2 : e.eliminatedIn === 'Q2' ? 1 : 0);
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    return a.bestTime - b.bestTime;
  });

  const nextStage: RaceSessionState['qualiStage'] = stage === 'Q1' ? 'Q2' : stage === 'Q2' ? 'Q3' : 'DONE';

  return {
    ...session,
    qualiStage: nextStage,
    qualifyingResults: finalSorted,
  };
}

function nowClock(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function initializeLiveRace(
  state: SaveState,
  session: RaceSessionState,
  plans: Record<string, DriverStrategyPlan>
): RaceSessionState {
  const circuit = state.circuits.find((c) => c.id === session.circuitId) || state.circuits[0];
  const grid = session.qualifyingResults;
  const rng = createRng(session.seed + 701);

  const cars: LiveCarState[] = grid.map((entry, idx) => {
    const driver = state.drivers.find((d) => d.id === entry.driverId)!;
    const team = state.teams.find((t) => t.id === entry.teamId)!;
    const plan = plans[driver.id];
    const isPlayer = team.id === state.playerTeamId;
    const setupBonus = isPlayer ? ((session.setupConfidence[driver.id] || 60) - 65) * 0.01 : 0.05;

    const defaultComp: TireCompound =
      session.weather === 'rain' ? 'wet' : session.weather === 'damp' ? 'inter' : idx % 3 === 0 ? 'soft' : 'medium';
    const startComp = plan?.startingCompound || defaultComp;
    const plannedPit = plan?.plannedPitLap || Math.round(circuit.simLaps * (startComp === 'soft' ? 0.36 : 0.52));

    return {
      driverId: driver.id,
      teamId: team.id,
      driverName: driver.name,
      driverCode: driver.code,
      teamShort: team.shortName,
      primaryColor: team.livery.primaryColor,
      secondaryColor: team.livery.secondaryColor,
      number: driver.number,
      isPlayer,
      position: idx + 1,
      gridPosition: idx + 1,
      lap: 1,
      lapProgress: Math.max(0.01, 0.995 - idx * 0.008),
      totalDistance: 0 - idx * 0.008,
      compound: startComp,
      tireHealth: 100,
      tireTemp: session.weather === 'rain' ? 76 : 92,
      fuel: 100,
      ers: 92,
      pitStops: 0,
      inPit: false,
      pitTimerSec: 0,
      pitRequested: false,
      nextCompound: plan?.nextCompound || (startComp === 'soft' ? 'medium' : 'hard'),
      paceMode: plan?.paceMode || 'balanced',
      energyMode: plan?.energyMode || 'balanced',
      status: 'RACING',
      bestLapSec: 0,
      lastLapSec: 0,
      currentLapElapsed: 0,
      gapToLeaderSec: idx * 0.32,
      intervalSec: idx === 0 ? 0 : 0.32,
      speedKmh: 285,
      activeAero: 'CURVA',
      overtakeMode: false,
      overtakeFlash: 0,
      lastPitLap: 0,
      plannedPitLap: plannedPit + Math.floor((rng() - 0.5) * 2),
      basePace: computeBaseLapForDriver(driver, team, circuit, session.weather, 'race', setupBonus),
    };
  });

  const firstPlayer = cars.find((c) => c.isPlayer) || cars[0];
  const initialRadio: RadioMessage[] = [
    {
      id: `rad_start_${Date.now()}`,
      lap: 1,
      driverCode: firstPlayer.driverCode,
      driverId: firstPlayer.driverId,
      channel: 'engineer',
      senderLabel: 'Engenheiro de Corrida',
      text: `Luzes apagadas no ${circuit.gpName}! Aerodinâmica Ativa 2026 habilitada após a volta 1. Foco em temperatura de pneus.`,
      tone: 'info',
      timestamp: nowClock(),
    },
  ];

  const posHist: Record<string, number[]> = {};
  cars.forEach((c) => { posHist[c.driverId] = [c.position]; });

  return {
    ...session,
    phase: 'live',
    cars,
    radioLog: initialRadio,
    eventsLog: [{ id: 'ev_start', lap: 1, text: `Largada autorizada! ${cars.length} carros na pista.`, type: 'overtake' }],
    selectedDriverId: firstPlayer.driverId,
    positionHistory: posHist,
    elapsedSec: 0,
    currentLap: 1,
    paused: false,
  };
}

export function tickRaceSimulation(
  state: SaveState,
  session: RaceSessionState,
  dtSec: number
): RaceSessionState {
  if (session.paused || session.phase !== 'live') return session;
  const circuit = state.circuits.find((c) => c.id === session.circuitId) || state.circuits[0];
  const dt = dtSec * session.speedMultiplier;
  const rng = createRng(session.seed + Math.floor(session.elapsedSec * 17));

  let weather = session.weather;
  let rainIntensity = session.rainIntensity;
  let safetyCarLaps = session.safetyCarLaps;
  const eventsLog = [...session.eventsLog];
  const radioLog = [...session.radioLog];

  // Dynamic weather transitions
  if (session.currentLap >= session.nextWeatherShiftLap && rng() < 0.008 * circuit.characteristics.rainChance * 2.5) {
    const options: WeatherCondition[] = ['dry', 'cloudy', 'damp', 'rain'];
    const target = options[Math.floor(rng() * options.length)];
    if (target !== weather) {
      weather = target;
      rainIntensity = target === 'rain' ? 0.85 : target === 'damp' ? 0.42 : 0;
      eventsLog.unshift({
        id: `ev_w_${Date.now()}_${session.currentLap}`,
        lap: session.currentLap,
        text: `Mudança climática! Pista agora em condição: ${getWeatherLabel(weather)}.`,
        type: 'weather',
      });
      const pc = session.cars.find((c) => c.isPlayer);
      if (pc) {
        radioLog.unshift({
          id: `rad_w_${Date.now()}`,
          lap: session.currentLap,
          driverCode: pc.driverCode,
          driverId: pc.driverId,
          channel: 'strategy',
          senderLabel: 'Estrategista',
          text: `Radar confirmou pista ${getWeatherLabel(weather).toLowerCase()}. Avalie parada para ${weather === 'rain' ? 'Chuva (W)' : weather === 'damp' ? 'Intermediário (I)' : 'Slicks'}.`,
          tone: weather === 'rain' || weather === 'damp' ? 'warn' : 'info',
          timestamp: nowClock(),
        });
      }
    }
  }

  const prevPositions = new Map(session.cars.map((c) => [c.driverId, c.position]));
  const simTimeScale = 4.6; // Snappy interactive broadcast pace

  const cars = session.cars.map((car) => {
    if (car.status === 'DNF') return car;
    const team = state.teams.find((t) => t.id === car.teamId);
    const driver = state.drivers.find((d) => d.id === car.driverId);

    // Pit stop countdown
    if (car.inPit) {
      const nextTimer = car.pitTimerSec - dt;
      if (nextTimer <= 0) {
        return {
          ...car,
          inPit: false,
          pitTimerSec: 0,
          compound: car.nextCompound,
          tireHealth: 100,
          tireTemp: weather === 'rain' ? 78 : 90,
          pitStops: car.pitStops + 1,
          lastPitLap: car.lap,
          pitRequested: false,
        };
      }
      return { ...car, pitTimerSec: nextTimer, speedKmh: 80 };
    }

    const tire = TIRE_INFO[car.compound];
    const paceMult =
      car.paceMode === 'attack' ? 1.028 :
      car.paceMode === 'push' ? 1.014 :
      car.paceMode === 'conserve' ? 0.982 : 1.0;

    // 2026 Active Aero: Straight Mode on straight sectors (~35% of lap), Corner Mode elsewhere
    const onStraight = (car.lapProgress > 0.04 && car.lapProgress < 0.24) || (car.lapProgress > 0.56 && car.lapProgress < 0.74);
    const activeAero: 'RETA' | 'CURVA' = onStraight && weather !== 'rain' ? 'RETA' : 'CURVA';

    // ERS & 2026 Overtake Mode (Manual Override)
    let ers = car.ers;
    let ersBoost = 0;
    let overtakeMode = false;
    if (car.energyMode === 'deploy' && ers > 8) {
      ers -= dt * 3.8;
      ersBoost = 0.016;
      overtakeMode = onStraight;
    } else if (car.energyMode === 'harvest') {
      ers = Math.min(100, ers + dt * 3.2);
      ersBoost = -0.008;
    } else {
      ers = Math.max(20, Math.min(100, ers + (onStraight ? -dt * 0.9 : dt * 1.4)));
      overtakeMode = onStraight && ers > 60 && car.intervalSec < 1.1 && car.position > 1;
    }

    // Weather mismatch penalty
    let weatherFactor = 1.0;
    if (weather === 'rain') {
      weatherFactor = car.compound === 'wet' ? 0.93 : car.compound === 'inter' ? 0.87 : 0.72;
    } else if (weather === 'damp') {
      weatherFactor = car.compound === 'inter' ? 0.96 : car.compound === 'wet' ? 0.9 : 0.83;
    } else {
      weatherFactor = car.compound === 'wet' ? 0.85 : car.compound === 'inter' ? 0.91 : 1.0;
    }

    // Tire degradation cliff
    const wearFactor = car.tireHealth < 25 ? 0.92 : car.tireHealth < 45 ? 0.965 : 1.0;
    const scFactor = safetyCarLaps > 0 ? 0.62 : 1.0;
    const noise = (rng() - 0.5) * 0.012;

    const effLapSec = Math.max(55, car.basePace / (paceMult * weatherFactor * wearFactor * (1 + ersBoost) * scFactor + noise));
    const dProgress = (dt * simTimeScale) / effLapSec;

    let nextProgress = car.lapProgress + dProgress;
    let nextLap = car.lap;
    let bestLapSec = car.bestLapSec;
    let lastLapSec = car.lastLapSec;
    let curElapsed = car.currentLapElapsed + dt * simTimeScale;
    let pitRequested = car.pitRequested;
    let nextCompound = car.nextCompound;

    if (nextProgress >= 1) {
      nextProgress -= 1;
      if (car.lap >= 1 && curElapsed > 40) {
        lastLapSec = curElapsed;
        if (bestLapSec === 0 || curElapsed < bestLapSec) bestLapSec = curElapsed;
      }
      curElapsed = 0;
      nextLap += 1;

      // AI pit logic
      if (!car.isPlayer && nextLap < session.totalLaps - 1) {
        const wrongTire =
          (weather === 'rain' && car.compound !== 'wet') ||
          (weather === 'damp' && car.compound !== 'inter') ||
          (weather === 'dry' && (car.compound === 'wet' || car.compound === 'inter'));
        if (wrongTire || car.tireHealth < 36 || nextLap === car.plannedPitLap) {
          pitRequested = true;
          nextCompound =
            weather === 'rain' ? 'wet' : weather === 'damp' ? 'inter' : car.compound === 'soft' ? 'medium' : 'hard';
        }
      }

      // Mechanical reliability check (rare)
      if (nextLap > 3 && rng() < (100 - (team?.car.reliability || 80)) * 0.00018) {
        eventsLog.unshift({
          id: `ev_dnf_${Date.now()}_${car.driverId}`,
          lap: nextLap,
          text: `${car.driverName} (${car.teamShort}) abandonou com problema técnico!`,
          type: 'incident',
        });
        if (car.isPlayer) {
          radioLog.unshift({
            id: `rad_dnf_${Date.now()}`,
            lap: nextLap,
            driverCode: car.driverCode,
            driverId: car.driverId,
            channel: 'driver',
            senderLabel: car.driverName,
            text: `Perdi potência na saída de curva! Vou ter que encostar o carro.`,
            tone: 'critical',
            timestamp: nowClock(),
          });
        }
        return { ...car, status: 'DNF' as const, dnfReason: 'Falha na unidade híbrida', speedKmh: 0 };
      }
    }

    // Enter pits at pit lane window
    if (pitRequested && nextProgress >= 0.9 && nextProgress <= 0.97 && car.lap < session.totalLaps) {
      const pitCrewLv = team?.facilities.pitCrew || 3;
      const pitChefBonus = team?.staff.some((s) => s.role === 'pit_chief') ? 0.35 : 0;
      const pitStopDuration = Math.max(2.1, 4.1 - pitCrewLv * 0.32 - pitChefBonus);
      eventsLog.unshift({
        id: `ev_pit_${Date.now()}_${car.driverId}_${car.lap}`,
        lap: car.lap,
        text: `${car.driverCode} nos boxes para ${TIRE_INFO[nextCompound].label}.`,
        type: 'pit',
      });
      return {
        ...car,
        inPit: true,
        pitTimerSec: pitStopDuration,
        nextCompound,
        speedKmh: 80,
      };
    }

    const wearControl = (team?.car.tireWearControl || 75) * 0.5 + (driver?.stats.tireManagement || 75) * 0.5;
    const paceWearMult = car.paceMode === 'attack' ? 1.38 : car.paceMode === 'push' ? 1.18 : car.paceMode === 'conserve' ? 0.78 : 1.0;
    const wearDelta = dt * simTimeScale * 0.036 * tire.wearRate * circuit.characteristics.tireWearFactor * paceWearMult * (1.28 - wearControl / 180);
    const tireHealth = Math.max(5, car.tireHealth - wearDelta);
    const tireTemp = Math.max(65, Math.min(118, (weather === 'rain' ? 76 : 92) + (car.paceMode === 'attack' ? 14 : car.paceMode === 'conserve' ? -7 : 2)));
    const fuel = Math.max(0, car.fuel - dProgress * (100 / Math.max(1, session.totalLaps)));
    const baseSpeed = activeAero === 'RETA' ? 324 : 212;
    const speedKmh = Math.round(baseSpeed + (overtakeMode ? 18 : 0) + (rng() - 0.5) * 14);

    return {
      ...car,
      lap: nextLap,
      lapProgress: nextProgress,
      totalDistance: nextLap - 1 + nextProgress,
      tireHealth,
      tireTemp,
      fuel,
      ers: Math.max(0, Math.min(100, ers)),
      bestLapSec,
      lastLapSec,
      currentLapElapsed: curElapsed,
      pitRequested,
      nextCompound,
      speedKmh: Math.max(95, speedKmh),
      activeAero,
      overtakeMode,
      overtakeFlash: Math.max(0, car.overtakeFlash - dt),
    };
  });

  // Sort positions
  const ordered = [...cars].sort((a, b) => {
    if (a.status === 'DNF' && b.status !== 'DNF') return 1;
    if (b.status === 'DNF' && a.status !== 'DNF') return -1;
    return b.totalDistance - a.totalDistance;
  });

  const leaderDist = ordered[0]?.totalDistance || 0;
  const positioned = ordered.map((c, idx) => {
    const pos = idx + 1;
    const prev = prevPositions.get(c.driverId) || pos;
    const gapDist = Math.max(0, leaderDist - c.totalDistance);
    const intDist = idx === 0 ? 0 : Math.max(0, ordered[idx - 1].totalDistance - c.totalDistance);
    return {
      ...c,
      position: pos,
      gapToLeaderSec: gapDist * circuit.baseLapTimeSec,
      intervalSec: intDist * circuit.baseLapTimeSec,
      overtakeFlash: prev > pos ? 1.5 : c.overtakeFlash,
    };
  });

  const maxLap = Math.min(session.totalLaps, Math.max(1, ...positioned.filter((c) => c.status === 'RACING').map((c) => c.lap)));

  // Safety car decay
  if (maxLap > session.lastProcessedLap && safetyCarLaps > 0) {
    safetyCarLaps -= 1;
  }

  // Record lap position history
  const positionHistory = { ...session.positionHistory };
  if (maxLap > session.lastProcessedLap) {
    positioned.forEach((c) => {
      positionHistory[c.driverId] = [...(positionHistory[c.driverId] || []), c.position].slice(-30);
    });
  }

  // Check race finish
  const leaderFinished = positioned.some((c) => c.status === 'RACING' && c.lap > session.totalLaps);
  if (leaderFinished) {
    const fastestCar = positioned
      .filter((c) => c.status === 'RACING' && c.bestLapSec > 0)
      .sort((a, b) => a.bestLapSec - b.bestLapSec)[0];

    const finalResults: RaceCarResult[] = positioned.map((c, idx) => ({
      driverId: c.driverId,
      teamId: c.teamId,
      position: idx + 1,
      gridPosition: c.gridPosition,
      status: c.status === 'DNF' ? 'DNF' : 'FINISHED',
      dnfReason: c.dnfReason,
      totalTimeSec: session.elapsedSec + c.gapToLeaderSec,
      gapToLeaderSec: c.gapToLeaderSec,
      pitStops: c.pitStops,
      bestLapSec: c.bestLapSec,
      points: c.status === 'DNF' ? 0 : POINTS_SCALE[idx] || 0,
      fastestLap: fastestCar?.driverId === c.driverId,
    }));

    return {
      ...session,
      phase: 'post_race',
      cars: positioned,
      weather,
      rainIntensity,
      safetyCarLaps,
      currentLap: session.totalLaps,
      elapsedSec: session.elapsedSec + dt,
      eventsLog: [{ id: `ev_fin_${Date.now()}`, lap: session.totalLaps, text: `Bandeirada quadriculada! ${positioned[0]?.driverName} vence!`, type: 'fastest' as const }, ...eventsLog].slice(0, 40),
      radioLog: radioLog.slice(0, 30),
      positionHistory,
      finalResults,
      paused: true,
    };
  }

  return {
    ...session,
    cars: positioned,
    weather,
    rainIntensity,
    safetyCarLaps,
    currentLap: maxLap,
    lastProcessedLap: maxLap > session.lastProcessedLap ? maxLap : session.lastProcessedLap,
    elapsedSec: session.elapsedSec + dt,
    eventsLog: eventsLog.slice(0, 40),
    radioLog: radioLog.slice(0, 30),
    positionHistory,
  };
}
