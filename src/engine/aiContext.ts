import { getPlayerTeam, getSortedConstructors } from './career';
import { computeCarOverall, formatMoney, getOperationsCost } from './economy';
import { TIRE_INFO, getWeatherLabel } from './simulation';
import { AIRaceRecommendation } from '../types/ai';
import { LiveCarState, RaceSessionState, SaveState } from '../types/game';

/**
 * Compact, grounded career snapshot shared across all 5 Gemini AI specialists.
 * Contains strictly real simulation state — no invented metrics.
 */
export function buildCareerAIContext(save: SaveState): Record<string, unknown> {
  const pt = getPlayerTeam(save);
  const sorted = getSortedConstructors(save);
  const constructorPos = sorted.findIndex((t) => t.id === pt.id) + 1;
  const leader = sorted[0];
  const round = save.calendar[Math.max(0, save.currentRound - 1)];
  const circuit = save.circuits.find((c) => c.id === round?.circuitId) || save.circuits[0];
  const teamDrivers = save.drivers.filter((d) => d.contract?.teamId === pt.id);
  const freeAgents = save.drivers
    .filter((d) => d.contract === null)
    .sort((a, b) => b.stats.overall - a.stats.overall)
    .slice(0, 5);

  const carEntries = Object.entries(pt.car) as [string, number][];
  const weakestStats = [...carEntries].sort((a, b) => a[1] - b[1]).slice(0, 3);
  const strongestStats = [...carEntries].sort((a, b) => b[1] - a[1]).slice(0, 2);

  return {
    temporada: save.season,
    etapaAtual: `${save.currentRound}/${save.calendar.length}`,
    proximoGP: circuit.gpName,
    circuito: circuit.name,
    pais: circuit.country,
    climaPrevisto: getWeatherLabel(round?.weatherForecast || 'dry'),
    caracteristicasPista: {
      extensaoKm: circuit.lengthKm,
      curvas: circuit.corners,
      isSprint: circuit.isSprint,
      desgastePneus: circuit.characteristics.tireWearFactor,
      pesoRetas: circuit.characteristics.straightWeight,
      pesoAero: circuit.characteristics.aeroWeight,
      dificuldadeUltrapassagem: circuit.characteristics.overtakeDifficulty,
    },
    equipe: {
      nome: pt.name,
      unidadePotencia: pt.powerUnit,
      posicaoConstrutores: constructorPos,
      pontos: pt.seasonPoints,
      diferencaLiderPts: leader ? leader.seasonPoints - pt.seasonPoints : 0,
      reputacao: pt.reputation,
      confiancaDiretoria: pt.boardConfidence,
      caixa: formatMoney(pt.budget, save.currency),
      custoOperacionalPorEtapa: formatMoney(getOperationsCost(pt), save.currency),
      patrocinadoresAtivos: save.sponsors.map((s) => ({
        nome: s.offer.name,
        meta: s.offer.objectiveLabel,
        restantes: s.racesRemaining,
      })),
    },
    carro: {
      overall: computeCarOverall(pt.car),
      overallLider: leader ? computeCarOverall(leader.car) : 0,
      pontosFracos: weakestStats.map(([k, v]) => `${k}:${v}`),
      pontosFortes: strongestStats.map(([k, v]) => `${k}:${v}`),
      projetosAtivos: pt.activeUpgrades.map((u) => `${u.name} (faltam ${u.remainingRaces} corridas)`),
      instalacoes: pt.facilities,
    },
    pilotos: teamDrivers.map((d) => ({
      nome: d.name,
      overall: d.stats.overall,
      potencial: d.stats.potential,
      idade: d.age,
      moral: d.morale,
      pontos: d.seasonPoints,
      anosContrato: d.contract?.yearsRemaining || 0,
      ultimosResultados: d.lastResults.slice(0, 4),
    })),
    agentesLivresTop: freeAgents.map((d) => ({
      nome: d.name,
      overall: d.stats.overall,
      potencial: d.stats.potential,
      idade: d.age,
      ficcional: !d.verification.isReal,
    })),
    objetivos: save.objectives.map((o) => ({
      meta: o.label,
      atual: o.current,
      alvo: o.target,
    })),
    decisoesRecentes: save.rememberedDecisions.slice(0, 4),
  };
}

/**
 * Deterministic tactical trigger detector during live races.
 * Uses strictly real simulation telemetry — zero invented data.
 */
export function detectLiveRaceAlert(
  save: SaveState,
  session: RaceSessionState,
  dismissedIds: Set<string>
): AIRaceRecommendation | null {
  const playerCars = session.cars.filter((c) => c.isPlayer && c.status === 'RACING' && !c.inPit);
  if (playerCars.length === 0) return null;

  for (const car of playerCars) {
    // 1. Wrong tire for current weather (CRITICAL)
    const needsWet = session.weather === 'rain' && car.compound !== 'wet';
    const needsInter = session.weather === 'damp' && car.compound !== 'inter';
    const needsSlick = (session.weather === 'dry' || session.weather === 'cloudy') && (car.compound === 'wet' || car.compound === 'inter');

    if (needsWet || needsInter || needsSlick) {
      const id = `trig_weather_${car.driverId}_${session.weather}`;
      if (!dismissedIds.has(id)) {
        const target = needsWet ? 'wet' : needsInter ? 'inter' : 'medium';
        return {
          id,
          driverId: car.driverId,
          driverCode: car.driverCode,
          lap: session.currentLap,
          priority: 'critico',
          headline: `Troca climática urgente — ${car.driverCode}`,
          message: `Pista agora ${getWeatherLabel(session.weather).toLowerCase()}, mas ${car.driverCode} segue com pneu ${TIRE_INFO[car.compound].label}.`,
          reasoning: `Com o composto inadequado para as condições atuais, o ritmo cai severamente. Parar para ${TIRE_INFO[target].label} protege a posição.`,
          actionType: needsWet ? 'pit_wet' : needsInter ? 'pit_inter' : 'pit_medium',
          actionLabel: `Box p/ ${TIRE_INFO[target].label}`,
          confidence: 95,
          source: 'telemetria',
        };
      }
    }

    // 2. Severe tire wear cliff (CRITICAL / IMPORTANT)
    if (car.tireHealth <= 36 && session.currentLap < session.totalLaps - 1 && !car.pitRequested) {
      const id = `trig_wear_${car.driverId}_${Math.floor(session.currentLap / 2)}`;
      if (!dismissedIds.has(id)) {
        const nextComp = car.compound === 'soft' ? 'medium' : 'hard';
        return {
          id,
          driverId: car.driverId,
          driverCode: car.driverCode,
          lap: session.currentLap,
          priority: car.tireHealth <= 25 ? 'critico' : 'importante',
          headline: `Desgaste elevado — ${car.driverCode} (${Math.round(car.tireHealth)}%)`,
          message: `Recomendação: considere chamar ${car.driverCode} aos boxes nesta volta. Os pneus ${TIRE_INFO[car.compound].label} estão perdendo aderência.`,
          reasoning: `Abaixo de 35% de integridade, a perda por volta aumenta rapidamente e abre risco de undercut pelos rivais próximos.`,
          actionType: nextComp === 'medium' ? 'pit_medium' : 'pit_hard',
          actionLabel: `Box p/ ${TIRE_INFO[nextComp].label}`,
          confidence: 88,
          source: 'telemetria',
        };
      }
    }

    // 3. Undercut / Attack opportunity when close behind with healthy ERS
    if (car.position > 1 && car.intervalSec > 0 && car.intervalSec < 1.35 && car.ers >= 65 && car.energyMode !== 'deploy') {
      const id = `trig_ers_${car.driverId}_${Math.floor(session.currentLap / 3)}`;
      if (!dismissedIds.has(id)) {
        const ahead = session.cars.find((x) => x.position === car.position - 1);
        return {
          id,
          driverId: car.driverId,
          driverCode: car.driverCode,
          lap: session.currentLap,
          priority: 'oportunidade',
          headline: `Janela de ultrapassagem — ${car.driverCode}`,
          message: `${car.driverCode} está a ${car.intervalSec.toFixed(2)}s de ${ahead?.driverCode || 'P' + (car.position - 1)} com ${Math.round(car.ers)}% de bateria.`,
          reasoning: `Acionar o Modo Descarga / Override nas retas maximiza a chance de ultrapassagem usando a vantagem elétrica atual.`,
          actionType: 'ers_deploy',
          actionLabel: 'Ativar ERS Ataque',
          confidence: 82,
          source: 'telemetria',
        };
      }
    }

    // 4. Low ERS battery recovery
    if (car.ers < 22 && car.energyMode === 'deploy') {
      const id = `trig_harvest_${car.driverId}_${Math.floor(session.currentLap / 3)}`;
      if (!dismissedIds.has(id)) {
        return {
          id,
          driverId: car.driverId,
          driverCode: car.driverCode,
          lap: session.currentLap,
          priority: 'importante',
          headline: `Bateria baixa — ${car.driverCode} (${Math.round(car.ers)}%)`,
          message: `Recomendo alternar ${car.driverCode} para modo Recuperação para evitar perda de potência híbrida no fim da reta.`,
          reasoning: `O regulamento 2026 depende de 50% de entrega elétrica. Preservar carga agora garante defesa contra rivais.`,
          actionType: 'ers_harvest',
          actionLabel: 'Modo Recuperação',
          confidence: 86,
          source: 'telemetria',
        };
      }
    }
  }

  return null;
}

export function buildRaceTelemetrySnapshot(save: SaveState, session: RaceSessionState, car: LiveCarState): Record<string, unknown> {
  const circuit = save.circuits.find((c) => c.id === session.circuitId) || save.circuits[0];
  const driver = save.drivers.find((d) => d.id === car.driverId);
  const ahead = session.cars.find((c) => c.position === car.position - 1);
  const behind = session.cars.find((c) => c.position === car.position + 1);
  return {
    circuito: circuit.gpName,
    nomePista: circuit.name,
    volta: `${session.currentLap}/${session.totalLaps}`,
    clima: getWeatherLabel(session.weather),
    piloto: car.driverName,
    personalidade: driver?.personality || 'equilibrada',
    posicao: `P${car.position}`,
    composto: TIRE_INFO[car.compound].label,
    saudePneuPct: Math.round(car.tireHealth),
    temperaturaPneuC: Math.round(car.tireTemp),
    paradas: car.pitStops,
    bateriaErsPct: Math.round(car.ers),
    combustivelPct: Math.round(car.fuel),
    velocidadeKmh: car.speedKmh,
    aeroAtiva: car.activeAero,
    modoRitmo: car.paceMode,
    carroAFrente: ahead ? `${ahead.driverCode} (gap ${car.intervalSec.toFixed(2)}s, ${TIRE_INFO[ahead.compound].label})` : 'Líder',
    carroAtras: behind ? `${behind.driverCode} (gap ${behind.intervalSec.toFixed(2)}s, ${TIRE_INFO[behind.compound].label})` : 'Último',
    setorAtual: car.lapProgress < 0.33 ? 'Setor 1' : car.lapProgress < 0.66 ? 'Setor 2' : 'Setor 3',
  };
}
