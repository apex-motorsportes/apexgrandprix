import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Box,
  Brain,
  Camera,
  Check,
  Flag,
  Loader2,
  Map as MapIcon,
  Mic,
  Pause,
  Play,
  Radio,
  Send,
  ShieldCheck,
  Sliders,
  Trophy,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { aiClient, AIAdvisorItem, AIInterviewEvaluation, AIInterviewQuestion } from '../../engine/aiClient';
import { buildCareerAIContext, buildRaceTelemetrySnapshot, detectLiveRaceAlert } from '../../engine/aiContext';
import { getPlayerTeam } from '../../engine/career';
import {
  TIRE_INFO,
  createInitialRaceSession,
  formatGap,
  formatLapTime,
  getWeatherLabel,
  initializeLiveRace,
  runQualifyingStage,
  simulatePracticeStint,
  tickRaceSimulation,
} from '../../engine/simulation';
import { AIRaceRecommendation, COMPOUND_FROM_ACTION, RaceAdviceAction } from '../../types/ai';
import {
  CarSetup,
  DriverStrategyPlan,
  EnergyMode,
  InterviewRecord,
  PaceMode,
  RaceCameraMode,
  RaceCarResult,
  RaceSessionState,
  SaveState,
  TireCompound,
} from '../../types/game';
import { Track3DCamera, Track3DViewport } from '../race/Track3DViewport';
import { TrackCanvas } from '../ui/TrackCanvas';

interface RaceWeekendProps {
  save: SaveState;
  onFinishRace: (results: RaceCarResult[], poleDriverId?: string) => void;
  onRecordInterview: (
    record: Omit<InterviewRecord, 'id' | 'season' | 'round' | 'dateLabel'>,
    articleBody: string
  ) => void;
}

const STAGES: { id: RaceSessionState['phase']; label: string }[] = [
  { id: 'briefing', label: '1. Briefing' },
  { id: 'practice', label: '2. Treino' },
  { id: 'qualifying', label: '3. Classificação' },
  { id: 'strategy', label: '4. Estratégia' },
  { id: 'live', label: '5. Corrida' },
  { id: 'post_race', label: '6. Pós-Corrida' },
];

export function RaceWeekend({ save, onFinishRace, onRecordInterview }: RaceWeekendProps) {
  const pt = getPlayerTeam(save);
  const round = save.calendar[Math.max(0, save.currentRound - 1)];
  const circuit = save.circuits.find((c) => c.id === round?.circuitId) || save.circuits[0];
  const playerDrivers = useMemo(
    () => save.drivers.filter((d) => d.contract?.teamId === pt.id),
    [save.drivers, pt.id]
  );

  const [session, setSession] = useState<RaceSessionState>(() =>
    createInitialRaceSession(save, save.currentRound)
  );
  const [practiceResults, setPracticeResults] = useState<Record<string, number>>({});
  const [qualiCompounds, setQualiCompounds] = useState<Record<string, TireCompound>>(() => {
    const map: Record<string, TireCompound> = {};
    const def: TireCompound =
      round?.weatherForecast === 'rain' ? 'wet' : round?.weatherForecast === 'damp' ? 'inter' : 'soft';
    playerDrivers.forEach((d) => { map[d.id] = def; });
    return map;
  });

  const [plans, setPlans] = useState<Record<string, DriverStrategyPlan>>(() => {
    const map: Record<string, DriverStrategyPlan> = {};
    const startDef: TireCompound =
      round?.weatherForecast === 'rain' ? 'wet' : round?.weatherForecast === 'damp' ? 'inter' : 'medium';
    playerDrivers.forEach((d, idx) => {
      map[d.id] = {
        driverId: d.id,
        startingCompound: idx === 0 && startDef === 'medium' ? 'soft' : startDef,
        plannedPitLap: Math.round(circuit.simLaps * (idx === 0 ? 0.38 : 0.52)),
        nextCompound: startDef === 'wet' ? 'wet' : startDef === 'inter' ? 'inter' : idx === 0 ? 'medium' : 'hard',
        paceMode: 'balanced',
        energyMode: 'balanced',
        pitRequested: false,
        requestedCompound: 'medium',
        autoWeatherPit: true,
      };
    });
    return map;
  });

  // 3D vs 2D Broadcast View & Cameras
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [camera3D, setCamera3D] = useState<Track3DCamera>('follow');

  // Proactive Pit Wall AI Advisor
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(() => new Set());
  const [aiExplanation, setAiExplanation] = useState<AIRaceRecommendation | null>(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);

  // Apex AI Radio state
  const [radioChannel, setRadioChannel] = useState<'driver' | 'engineer' | 'strategy' | 'technical'>('engineer');
  const [radioInput, setRadioInput] = useState('');
  const [radioLoading, setRadioLoading] = useState(false);
  const [radioError, setRadioError] = useState<string | null>(null);

  // Post-race AI Press Conference + Analyst Report
  const [prQuestion, setPrQuestion] = useState<AIInterviewQuestion | null>(null);
  const [prAnswer, setPrAnswer] = useState('');
  const [prEval, setPrEval] = useState<AIInterviewEvaluation | null>(null);
  const [prLoading, setPrLoading] = useState(false);
  const [prError, setPrError] = useState<string | null>(null);
  const [analystReport, setAnalystReport] = useState<AIAdvisorItem[] | null>(null);
  const [analystLoading, setAnalystLoading] = useState(false);
  const [analystError, setAnalystError] = useState<string | null>(null);

  const lastTickRef = useRef<number>(Date.now());

  // Live Race Simulation Loop
  useEffect(() => {
    if (session.phase !== 'live' || session.paused) return;
    lastTickRef.current = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const dtSec = Math.min(0.18, (now - lastTickRef.current) / 1000);
      lastTickRef.current = now;
      setSession((prev) => (prev.phase === 'live' ? tickRaceSimulation(save, prev, dtSec) : prev));
    }, 85);
    return () => clearInterval(timer);
  }, [session.phase, session.paused, save]);

  const updateSetup = (driverId: string, key: keyof CarSetup, val: number) => {
    setSession((prev) => ({
      ...prev,
      setup: {
        ...prev.setup,
        [driverId]: { ...prev.setup[driverId], [key]: val },
      },
    }));
  };

  const handleRunPractice = (driverId: string) => {
    const drv = playerDrivers.find((d) => d.id === driverId);
    if (!drv) return;
    const comp: TireCompound =
      session.weather === 'rain' ? 'wet' : session.weather === 'damp' ? 'inter' : 'soft';
    const res = simulatePracticeStint(save, circuit, drv, pt, session.setup[driverId], comp);
    setPracticeResults((prev) => ({ ...prev, [driverId]: res.lapTimeSec }));
    setSession((prev) => ({
      ...prev,
      practiceCompleted: true,
      setupConfidence: { ...prev.setupConfidence, [driverId]: res.confidence },
      practiceFeedback: { ...prev.practiceFeedback, [driverId]: res.feedback },
    }));
  };

  const handleRunQualiStage = () => {
    setSession((prev) => runQualifyingStage(save, prev, qualiCompounds));
  };

  const handleStartRace = () => {
    setSession((prev) => initializeLiveRace(save, prev, plans));
  };

  const updateLiveCar = (
    driverId: string,
    patch: { paceMode?: PaceMode; energyMode?: EnergyMode; pitRequested?: boolean; nextCompound?: TireCompound }
  ) => {
    setSession((prev) => ({
      ...prev,
      cars: prev.cars.map((c) => (c.driverId === driverId ? { ...c, ...patch } : c)),
    }));
  };

  const applyRaceAdviceAction = (driverId: string, actionType: RaceAdviceAction) => {
    const pitComp = COMPOUND_FROM_ACTION[actionType];
    if (pitComp) {
      updateLiveCar(driverId, { pitRequested: true, nextCompound: pitComp });
      return;
    }
    if (actionType === 'pace_conserve') updateLiveCar(driverId, { paceMode: 'conserve' });
    if (actionType === 'pace_balanced') updateLiveCar(driverId, { paceMode: 'balanced' });
    if (actionType === 'pace_attack') updateLiveCar(driverId, { paceMode: 'attack' });
    if (actionType === 'ers_harvest') updateLiveCar(driverId, { energyMode: 'harvest' });
    if (actionType === 'ers_deploy') updateLiveCar(driverId, { energyMode: 'deploy' });
  };

  const liveAlert = useMemo(() => {
    if (session.phase !== 'live') return null;
    return detectLiveRaceAlert(save, session, dismissedAlerts);
  }, [save, session, dismissedAlerts]);

  const activeAdvice = aiExplanation || liveAlert;

  const handleDismissAdvice = (id: string) => {
    setDismissedAlerts((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    if (aiExplanation?.id === id) setAiExplanation(null);
    setAdviceError(null);
  };

  const handleAcceptAdvice = (advice: AIRaceRecommendation) => {
    applyRaceAdviceAction(advice.driverId, advice.actionType);
    handleDismissAdvice(advice.id);
  };

  const handleExplainWithAI = async (advice: AIRaceRecommendation) => {
    const targetCar = session.cars.find((c) => c.driverId === advice.driverId);
    if (!targetCar) return;
    setAdviceLoading(true);
    setAdviceError(null);
    try {
      const snapshot = buildRaceTelemetrySnapshot(save, session, targetCar);
      const resp = await aiClient.raceAdvice(advice.headline, snapshot, advice.message);
      setAiExplanation({
        ...resp,
        id: advice.id,
        driverId: advice.driverId,
        driverCode: advice.driverCode,
        lap: session.currentLap,
        source: 'ia',
      });
    } catch (err) {
      setAdviceError(err instanceof Error ? err.message : 'Falha ao consultar engenheiro IA.');
    } finally {
      setAdviceLoading(false);
    }
  };

  const handleGenerateAnalystReport = async () => {
    setAnalystLoading(true);
    setAnalystError(null);
    const results = session.finalResults || [];
    const summary = results
      .filter((r) => r.teamId === pt.id)
      .map((r) => {
        const name = save.drivers.find((d) => d.id === r.driverId)?.name || r.driverId;
        return `${name}: P${r.position} (largou P${r.gridPosition}, ${r.pitStops} paradas, melhor volta ${formatLapTime(r.bestLapSec)}, ${r.status})`;
      });
    try {
      const res = await aiClient.askSpecialist(
        'analista_desempenho',
        {
          ...buildCareerAIContext(save),
          resultadoCorrida: {
            gp: circuit.gpName,
            climaFinal: getWeatherLabel(session.weather),
            equipe: summary,
          },
        },
        `Analise o desempenho da ${pt.name} no ${circuit.gpName} comparando posição de largada, chegada, paradas e ritmo.`
      );
      setAnalystReport(res.recommendations);
    } catch (err) {
      setAnalystError(err instanceof Error ? err.message : 'Falha ao gerar análise de dados.');
    } finally {
      setAnalystLoading(false);
    }
  };

  const handleSendRadio = async () => {
    if (!radioInput.trim()) return;
    const focus =
      session.cars.find((c) => c.driverId === session.selectedDriverId) ||
      session.cars.find((c) => c.isPlayer) ||
      session.cars[0];
    if (!focus) return;

    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const userMsg = radioInput.trim();
    setRadioInput('');
    setRadioError(null);

    setSession((prev) => ({
      ...prev,
      radioLog: [
        {
          id: `rad_p_${Date.now()}`,
          lap: prev.currentLap,
          driverCode: focus.driverCode,
          driverId: focus.driverId,
          channel: 'principal' as const,
          senderLabel: 'Você (Chefe)',
          text: userMsg,
          tone: 'info' as const,
          timestamp: ts,
        },
        ...prev.radioLog,
      ].slice(0, 30),
    }));

    setRadioLoading(true);
    try {
      const resp = await aiClient.sendRadio(userMsg, radioChannel, {
        ...buildRaceTelemetrySnapshot(save, session, focus),
        gapToLeader: formatGap(focus.gapToLeaderSec),
        totalLaps: session.totalLaps,
      });

      const senderMap = {
        driver: focus.driverName,
        engineer: 'Engenheiro de Corrida',
        strategy: 'Estrategista',
        technical: 'Engenharia Técnica',
      };

      setSession((prev) => ({
        ...prev,
        radioLog: [
          {
            id: `rad_ai_${Date.now()}`,
            lap: prev.currentLap,
            driverCode: focus.driverCode,
            driverId: focus.driverId,
            channel: radioChannel,
            senderLabel: senderMap[radioChannel],
            text: resp.reply,
            tone: resp.tone,
            timestamp: ts,
          },
          ...prev.radioLog,
        ].slice(0, 30),
      }));

      // Apply recommended pit/mode action only when explicit
      if (resp.recommendedAction === 'pace_attack') updateLiveCar(focus.driverId, { paceMode: 'attack' });
      if (resp.recommendedAction === 'pace_conserve') updateLiveCar(focus.driverId, { paceMode: 'conserve' });
      if (resp.recommendedAction === 'ers_deploy') updateLiveCar(focus.driverId, { energyMode: 'deploy' });
      if (resp.recommendedAction === 'ers_harvest') updateLiveCar(focus.driverId, { energyMode: 'harvest' });
    } catch (err) {
      setRadioError(err instanceof Error ? err.message : 'Falha no rádio IA.');
    } finally {
      setRadioLoading(false);
    }
  };

  const handleGeneratePostRaceQuestion = async () => {
    setPrLoading(true);
    setPrError(null);
    setPrEval(null);
    setPrAnswer('');
    const results = session.finalResults || [];
    const playerRes = results
      .filter((r) => r.teamId === pt.id)
      .map((r) => `${save.drivers.find((d) => d.id === r.driverId)?.name}: P${r.position} (${r.status})`);
    try {
      const q = await aiClient.generateInterviewQuestion({
        stage: 'post_race',
        teamName: pt.name,
        principalName: pt.principalName,
        gpName: circuit.gpName,
        weather: getWeatherLabel(session.weather),
        playerResults: playerRes,
      });
      setPrQuestion(q);
    } catch (err) {
      setPrError(err instanceof Error ? err.message : 'Erro ao iniciar coletiva.');
    } finally {
      setPrLoading(false);
    }
  };

  const handleSendPostRaceAnswer = async () => {
    if (!prQuestion || !prAnswer.trim()) return;
    setPrLoading(true);
    setPrError(null);
    const results = session.finalResults || [];
    const playerRes = results
      .filter((r) => r.teamId === pt.id)
      .map((r) => `${save.drivers.find((d) => d.id === r.driverId)?.name}: P${r.position}`);
    try {
      const ev = await aiClient.evaluateInterviewAnswer(
        { stage: 'post_race', teamName: pt.name, gpName: circuit.gpName, playerResults: playerRes },
        prQuestion.question,
        prAnswer.trim()
      );
      setPrEval(ev);
      onRecordInterview(
        {
          stage: 'post_race',
          outlet: prQuestion.outlet,
          reporter: prQuestion.reporter,
          question: prQuestion.question,
          answer: prAnswer.trim(),
          reaction: ev.reaction,
          headline: ev.headline,
          reputationDelta: ev.reputationDelta,
          moraleDelta: ev.moraleDelta,
          boardDelta: ev.boardDelta,
          fanbaseDelta: ev.fanbaseDelta,
        },
        ev.articleBody
      );
    } catch (err) {
      setPrError(err instanceof Error ? err.message : 'Erro ao avaliar declaração.');
    } finally {
      setPrLoading(false);
    }
  };

  const focusCar =
    session.cars.find((c) => c.driverId === session.selectedDriverId) ||
    session.cars.find((c) => c.isPlayer) ||
    session.cars[0];

  const poleDriverId = session.qualifyingResults[0]?.driverId;

  return (
    <div className="space-y-5">
      {/* Stage Progress Bar */}
      <div className="bg-[#12151C] border border-white/10 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono uppercase text-[#E11D2E]">
            Etapa {save.currentRound}/{save.calendar.length} · {round?.dateLabel}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white leading-none">
            {circuit.gpName}
          </h1>
        </div>
        <div className="flex flex-wrap gap-1">
          {STAGES.map((st) => (
            <div
              key={st.id}
              className={`px-2.5 py-1 rounded text-[11px] font-mono ${
                session.phase === st.id
                  ? 'bg-[#E11D2E] text-white font-bold'
                  : 'bg-white/5 text-zinc-500'
              }`}
            >
              {st.label}
            </div>
          ))}
        </div>
      </div>

      {/* STAGE 1: BRIEFING */}
      {session.phase === 'briefing' && (
        <div className="space-y-4">
          <div className="rounded-lg overflow-hidden border border-white/10 bg-[#0B0D10]">
            <Track3DViewport
              circuit={circuit}
              cars={[]}
              weather={session.weather}
              selectedDriverId={null}
              cameraMode="aerial"
              heightClass="h-[240px] sm:h-[300px]"
              interactiveOrbit
            />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-[#12151C] border border-white/10 rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl uppercase font-bold text-white">Briefing da Etapa</h2>
                <span className="font-mono text-xs text-zinc-300">Clima previsto: <strong>{getWeatherLabel(session.weather)}</strong></span>
              </div>
              <p className="text-sm text-zinc-300">{circuit.historyContext}</p>
              <p className="text-xs text-zinc-400 bg-[#0B0D10] border border-white/10 rounded p-3">{circuit.surfaceNote}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="bg-[#0B0D10] rounded p-3">
                  <div className="text-[10px] font-mono text-zinc-500 uppercase">Extensão</div>
                  <div className="font-mono text-base font-bold text-white">{circuit.lengthKm.toFixed(3)} km</div>
                </div>
                <div className="bg-[#0B0D10] rounded p-3">
                  <div className="text-[10px] font-mono text-zinc-500 uppercase">Curvas</div>
                  <div className="font-mono text-base font-bold text-white">{circuit.corners}</div>
                </div>
                <div className="bg-[#0B0D10] rounded p-3">
                  <div className="text-[10px] font-mono text-zinc-500 uppercase">Voltas Oficiais</div>
                  <div className="font-mono text-base font-bold text-white">{circuit.laps}</div>
                </div>
                <div className="bg-[#0B0D10] rounded p-3">
                  <div className="text-[10px] font-mono text-zinc-500 uppercase">Voltas Sim.</div>
                  <div className="font-mono text-base font-bold text-[#E11D2E]">{circuit.simLaps}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>{circuit.verification.source} · Verificado em {circuit.verification.verifiedAt}</span>
              </div>
            </div>

          <div className="lg:col-span-5 bg-[#12151C] border border-white/10 rounded-lg p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <h3 className="font-display text-xl uppercase font-bold text-white">Regras Ativas 2026</h3>
              <ul className="space-y-2 text-xs text-zinc-300">
                <li>• Aerodinâmica Ativa: transição automática entre <strong>Modo Reta</strong> e <strong>Modo Curva</strong>.</li>
                <li>• Modo Ultrapassagem (Manual Override): impulso elétrico extra disponível em retas.</li>
                <li>• Classificação oficial: <strong>Q1 → Q2 (16) → Q3 (Top 10)</strong>.</li>
              </ul>
              {save.sponsors.length > 0 && (
                <div className="pt-2 border-t border-white/10">
                  <div className="text-[10px] font-mono uppercase text-zinc-500 mb-1">Metas de Patrocínio</div>
                  {save.sponsors.map((sp) => (
                    <div key={sp.offer.id} className="text-xs text-zinc-300">
                      • {sp.offer.name}: <strong>{sp.offer.objectiveLabel}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSession((prev) => ({ ...prev, phase: 'practice' }))}
              className="w-full py-3 bg-[#E11D2E] hover:bg-[#c81827] text-white font-display text-xl uppercase font-bold rounded"
            >
              Ir para Treino Livre
            </button>
          </div>
          </div>
        </div>
      )}

      {/* STAGE 2: PRACTICE */}
      {session.phase === 'practice' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {playerDrivers.map((d) => {
              const s = session.setup[d.id];
              const conf = session.setupConfidence[d.id] || 60;
              return (
                <div key={d.id} className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono text-[#E11D2E] font-bold mr-2">#{d.number}</span>
                      <span className="font-display text-2xl font-bold uppercase text-white">{d.name}</span>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-lg font-bold text-white">{conf}%</div>
                      <div className="text-[10px] text-zinc-500">CONFIANÇA SETUP</div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {[
                      { k: 'frontWing' as const, label: 'Asa Dianteira' },
                      { k: 'rearWing' as const, label: 'Asa Traseira' },
                      { k: 'suspension' as const, label: 'Rigidez Suspensão' },
                      { k: 'gearRatio' as const, label: 'Relação de Marchas' },
                      { k: 'cooling' as const, label: 'Refrigeração' },
                    ].map((row) => (
                      <div key={row.k}>
                        <div className="flex justify-between text-xs mb-0.5">
                          <span className="text-zinc-400 flex items-center gap-1"><Sliders className="w-3 h-3" /> {row.label}</span>
                          <span className="font-mono text-white">{s[row.k]}/10</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={10}
                          value={s[row.k]}
                          onChange={(e) => updateSetup(d.id, row.k, Number(e.target.value))}
                          className="w-full accent-[#E11D2E]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="bg-[#0B0D10] border border-white/10 rounded p-3 text-xs space-y-1">
                    <div className="flex justify-between font-mono">
                      <span className="text-zinc-400">Melhor volta treino:</span>
                      <span className="text-white font-bold">{formatLapTime(practiceResults[d.id] || 0)}</span>
                    </div>
                    <p className="text-zinc-300">{session.practiceFeedback[d.id]}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRunPractice(d.id)}
                    className="w-full py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded flex items-center justify-center gap-1.5"
                  >
                    <Wrench className="w-3.5 h-3.5" /> Testar Acerto na Pista
                  </button>
                </div>
              );
            })}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setSession((prev) => ({ ...prev, phase: 'qualifying' }))}
              className="px-6 py-3 bg-[#E11D2E] hover:bg-[#c81827] text-white font-display text-xl uppercase font-bold rounded"
            >
              Avançar para Classificação (Q1/Q2/Q3)
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: OFFICIAL 2026 QUALIFYING */}
      {session.phase === 'qualifying' && (
        <div className="space-y-4">
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase text-[#E11D2E]">
                Sessão Atual: {session.qualiStage === 'DONE' ? 'Grid Definido' : session.qualiStage}
              </div>
              <div className="text-xs text-zinc-400">
                Formato oficial 2026: Q1 ({session.qualifyingResults.length}→16) · Q2 (16→10) · Q3 (Top 10 disputa a pole)
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {playerDrivers.map((d) => (
                <div key={d.id} className="flex items-center gap-1.5 text-xs">
                  <span className="font-mono text-zinc-300">{d.code}:</span>
                  <select
                    value={qualiCompounds[d.id]}
                    onChange={(e) => setQualiCompounds((p) => ({ ...p, [d.id]: e.target.value as TireCompound }))}
                    className="bg-[#0B0D10] border border-white/15 rounded px-2 py-1 text-xs text-white"
                  >
                    {(['soft', 'medium', 'hard', 'inter', 'wet'] as TireCompound[]).map((c) => (
                      <option key={c} value={c}>{TIRE_INFO[c].label}</option>
                    ))}
                  </select>
                </div>
              ))}
              {session.qualiStage !== 'DONE' ? (
                <button
                  type="button"
                  onClick={handleRunQualiStage}
                  className="px-5 py-2 bg-[#E11D2E] hover:bg-[#c81827] text-white text-sm font-semibold rounded"
                >
                  Executar {session.qualiStage}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSession((prev) => ({ ...prev, phase: 'strategy' }))}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded"
                >
                  Ir para Sala de Estratégia
                </button>
              )}
            </div>
          </div>

          <div className="bg-[#12151C] border border-white/10 rounded-lg overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] font-mono uppercase text-zinc-500 text-left">
                  <th className="py-2.5 px-3">Pos</th>
                  <th className="py-2.5 px-3">Piloto</th>
                  <th className="py-2.5 px-3">Equipe</th>
                  <th className="py-2.5 px-3">Q1</th>
                  <th className="py-2.5 px-3">Q2</th>
                  <th className="py-2.5 px-3">Q3</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono">
                {session.qualifyingResults.map((q, idx) => {
                  const drv = save.drivers.find((d) => d.id === q.driverId);
                  const team = save.teams.find((t) => t.id === q.teamId);
                  return (
                    <tr key={q.driverId} className={team?.isPlayer ? 'bg-[#E11D2E]/12' : ''}>
                      <td className="py-2 px-3 font-bold text-white">P{idx + 1}</td>
                      <td className="py-2 px-3 font-sans font-semibold text-white">{drv?.name}</td>
                      <td className="py-2 px-3 font-sans text-zinc-400">{team?.shortName}</td>
                      <td className="py-2 px-3 text-zinc-300">{q.q1Time ? formatLapTime(q.q1Time) : '—'}</td>
                      <td className="py-2 px-3 text-zinc-300">{q.q2Time ? formatLapTime(q.q2Time) : '—'}</td>
                      <td className="py-2 px-3 text-white font-bold">{q.q3Time ? formatLapTime(q.q3Time) : '—'}</td>
                      <td className="py-2 px-3 text-[10px]">
                        {q.eliminatedIn ? (
                          <span className="text-red-400">Elim. {q.eliminatedIn}</span>
                        ) : session.qualiStage === 'DONE' && idx === 0 ? (
                          <span className="text-amber-400 font-bold">POLE</span>
                        ) : (
                          <span className="text-emerald-400">Ativo</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STAGE 4: STRATEGY ROOM */}
      {session.phase === 'strategy' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {playerDrivers.map((d) => {
              const gridPos = session.qualifyingResults.findIndex((q) => q.driverId === d.id) + 1;
              const plan = plans[d.id];
              return (
                <div key={d.id} className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono text-[#E11D2E] font-bold mr-2">P{gridPos}</span>
                      <span className="font-display text-2xl font-bold uppercase text-white">{d.name}</span>
                    </div>
                    <span className="text-xs font-mono text-zinc-400">Setup {session.setupConfidence[d.id]}%</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-zinc-400 font-mono uppercase text-[10px] block mb-1">Pneu de Largada</label>
                      <select
                        value={plan.startingCompound}
                        onChange={(e) =>
                          setPlans((p) => ({ ...p, [d.id]: { ...p[d.id], startingCompound: e.target.value as TireCompound } }))
                        }
                        className="w-full bg-[#0B0D10] border border-white/15 rounded px-2.5 py-2 text-white"
                      >
                        {(['soft', 'medium', 'hard', 'inter', 'wet'] as TireCompound[]).map((c) => (
                          <option key={c} value={c}>{TIRE_INFO[c].label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-zinc-400 font-mono uppercase text-[10px] block mb-1">Volta Pit Stop</label>
                      <input
                        type="number"
                        min={3}
                        max={circuit.simLaps - 2}
                        value={plan.plannedPitLap}
                        onChange={(e) =>
                          setPlans((p) => ({ ...p, [d.id]: { ...p[d.id], plannedPitLap: Number(e.target.value) } }))
                        }
                        className="w-full bg-[#0B0D10] border border-white/15 rounded px-2.5 py-2 font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 font-mono uppercase text-[10px] block mb-1">Próximo Composto</label>
                      <select
                        value={plan.nextCompound}
                        onChange={(e) =>
                          setPlans((p) => ({ ...p, [d.id]: { ...p[d.id], nextCompound: e.target.value as TireCompound } }))
                        }
                        className="w-full bg-[#0B0D10] border border-white/15 rounded px-2.5 py-2 text-white"
                      >
                        {(['soft', 'medium', 'hard', 'inter', 'wet'] as TireCompound[]).map((c) => (
                          <option key={c} value={c}>{TIRE_INFO[c].label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-zinc-400 font-mono uppercase text-[10px] block mb-1">Ritmo Inicial</label>
                      <select
                        value={plan.paceMode}
                        onChange={(e) =>
                          setPlans((p) => ({ ...p, [d.id]: { ...p[d.id], paceMode: e.target.value as PaceMode } }))
                        }
                        className="w-full bg-[#0B0D10] border border-white/15 rounded px-2.5 py-2 text-white"
                      >
                        <option value="conserve">Conservar</option>
                        <option value="balanced">Equilibrado</option>
                        <option value="push">Forçar</option>
                        <option value="attack">Ataque Total</option>
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleStartRace}
              className="px-7 py-3.5 bg-[#E11D2E] hover:bg-[#c81827] text-white font-display text-2xl uppercase font-bold rounded flex items-center gap-2"
            >
              <Flag className="w-5 h-5" /> Apagar as Luzes & Largar!
            </button>
          </div>
        </div>
      )}

      {/* STAGE 5: LIVE RACE */}
      {session.phase === 'live' && (
        <div className="space-y-4">
          {/* Broadcast Top Control Bar */}
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4 font-mono text-xs">
              <span className="text-white font-bold text-sm">
                VOLTA {session.currentLap}/{session.totalLaps}
              </span>
              <span className="text-zinc-300">Clima: {getWeatherLabel(session.weather)}</span>
              {focusCar && (
                <span className="text-sky-400 flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5" /> AERO: {focusCar.activeAero}
                  {focusCar.overtakeMode ? ' · OVERRIDE' : ''}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSession((p) => ({ ...p, paused: !p.paused }))}
                className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-white text-xs font-mono flex items-center gap-1"
              >
                {session.paused ? <><Play className="w-3.5 h-3.5" /> Continuar</> : <><Pause className="w-3.5 h-3.5" /> Pausar</>}
              </button>
              {([1, 2, 4] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSession((p) => ({ ...p, speedMultiplier: sp }))}
                  className={`px-2.5 py-1.5 rounded text-xs font-mono ${
                    session.speedMultiplier === sp ? 'bg-[#E11D2E] text-white' : 'bg-white/5 text-zinc-400'
                  }`}
                >
                  {sp}x
                </button>
              ))}
              <div className="w-px h-5 bg-white/10 mx-1 hidden sm:block" />
              <div className="flex bg-[#0B0D10] border border-white/10 rounded p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`px-2 py-1 rounded text-[11px] font-mono flex items-center gap-1 ${
                    viewMode === '3d' ? 'bg-[#E11D2E] text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Box className="w-3 h-3" /> 3D
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('2d')}
                  className={`px-2 py-1 rounded text-[11px] font-mono flex items-center gap-1 ${
                    viewMode === '2d' ? 'bg-[#E11D2E] text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <MapIcon className="w-3 h-3" /> 2D
                </button>
              </div>
              <span className="text-[10px] font-mono text-zinc-500 hidden sm:flex items-center gap-1">
                <Camera className="w-3 h-3" />
              </span>
              {viewMode === '3d'
                ? (
                    [
                      { id: 'aerial', label: 'Aérea' },
                      { id: 'follow', label: 'Seguir' },
                      { id: 'side', label: 'Lateral' },
                      { id: 'cockpit', label: 'Cockpit' },
                      { id: 'corner', label: 'Curva' },
                      { id: 'pit', label: 'Boxes' },
                      { id: 'start', label: 'Largada' },
                    ] as { id: Track3DCamera; label: string }[]
                  ).map((cm) => (
                    <button
                      key={cm.id}
                      type="button"
                      onClick={() => setCamera3D(cm.id)}
                      className={`px-2 py-1 rounded text-[11px] font-medium ${
                        camera3D === cm.id ? 'bg-white text-[#0B0D10]' : 'bg-white/5 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {cm.label}
                    </button>
                  ))
                : (
                    [
                      { id: 'overview', label: 'Geral' },
                      { id: 'team', label: 'Equipe' },
                      { id: 'leaders', label: 'Líderes' },
                      { id: 'onboard', label: 'Onboard' },
                    ] as { id: RaceCameraMode; label: string }[]
                  ).map((cm) => (
                    <button
                      key={cm.id}
                      type="button"
                      onClick={() => setSession((p) => ({ ...p, cameraMode: cm.id }))}
                      className={`px-2.5 py-1.5 rounded text-[11px] font-medium ${
                        session.cameraMode === cm.id ? 'bg-white text-[#0B0D10]' : 'bg-white/5 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {cm.label}
                    </button>
                  ))}
            </div>
          </div>

          {/* Proactive Live Pit Wall AI Strategy Advisor Banner */}
          {activeAdvice && (
            <div
              className={`rounded-lg border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-panel-in ${
                activeAdvice.priority === 'critico'
                  ? 'bg-red-950/40 border-red-500/50'
                  : activeAdvice.priority === 'oportunidade'
                  ? 'bg-emerald-950/35 border-emerald-500/45'
                  : 'bg-amber-950/35 border-amber-500/45'
              }`}
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase">
                  <Brain className="w-3.5 h-3.5 text-[#E11D2E]" />
                  <span className="text-white font-bold">{activeAdvice.headline}</span>
                  <span className="text-zinc-400">
                    · {activeAdvice.source === 'ia' ? 'Análise Gemini IA' : 'Alerta Telemetria'} · Confiança {activeAdvice.confidence}%
                  </span>
                </div>
                <p className="text-xs text-zinc-200">{activeAdvice.message}</p>
                {activeAdvice.source === 'ia' && (
                  <p className="text-[11px] text-zinc-400 italic">{activeAdvice.reasoning}</p>
                )}
                {adviceError && <p className="text-[11px] text-amber-300">{adviceError}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {activeAdvice.actionType !== 'none' && (
                  <button
                    type="button"
                    onClick={() => handleAcceptAdvice(activeAdvice)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> {activeAdvice.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  disabled={adviceLoading}
                  onClick={() => handleExplainWithAI(activeAdvice)}
                  className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white text-xs font-medium rounded flex items-center gap-1"
                >
                  {adviceLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Brain className="w-3 h-3" />}
                  Explicar (IA)
                </button>
                <button
                  type="button"
                  onClick={() => handleDismissAdvice(activeAdvice.id)}
                  className="p-1.5 bg-white/5 hover:bg-white/15 text-zinc-300 rounded"
                  title="Dispensar recomendação"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Live Timing Tower */}
            <div className="xl:col-span-3 bg-[#12151C] border border-white/10 rounded-lg overflow-hidden">
              <div className="px-3 py-2 border-b border-white/10 text-[10px] font-mono uppercase text-zinc-400 flex justify-between">
                <span>Pos · Piloto</span>
                <span>Gap / Pneu</span>
              </div>
              <div className="divide-y divide-white/5 max-h-[520px] overflow-y-auto">
                {session.cars.map((c) => {
                  const sel = c.driverId === session.selectedDriverId;
                  return (
                    <button
                      key={c.driverId}
                      type="button"
                      onClick={() => setSession((p) => ({ ...p, selectedDriverId: c.driverId }))}
                      className={`w-full px-3 py-1.5 flex items-center justify-between text-xs font-mono text-left transition-colors ${
                        sel ? 'bg-[#E11D2E]/25' : c.isPlayer ? 'bg-[#E11D2E]/10' : 'hover:bg-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="w-5 text-zinc-400">{c.position}</span>
                        <span className="w-1 h-4 rounded-full shrink-0" style={{ backgroundColor: c.primaryColor }} />
                        <span className={`font-bold ${c.isPlayer ? 'text-amber-300' : 'text-white'}`}>{c.driverCode}</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-zinc-400">
                          {c.status === 'DNF' ? 'DNF' : c.inPit ? 'PIT' : c.position === 1 ? 'LÍD' : `+${c.gapToLeaderSec.toFixed(1)}`}
                        </span>
                        <span
                          className="w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center text-[#0B0D10]"
                          style={{ backgroundColor: TIRE_INFO[c.compound].color }}
                        >
                          {TIRE_INFO[c.compound].short}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Track 3D / 2D + Pit Wall Driver Controls */}
            <div className="xl:col-span-6 space-y-4">
              {viewMode === '3d' ? (
                <Track3DViewport
                  circuit={circuit}
                  cars={session.cars}
                  weather={session.weather}
                  selectedDriverId={session.selectedDriverId}
                  cameraMode={camera3D}
                  heightClass="h-[340px] sm:h-[390px]"
                  interactiveOrbit={camera3D === 'aerial'}
                />
              ) : (
                <TrackCanvas
                  circuit={circuit}
                  cars={session.cars}
                  weather={session.weather}
                  selectedDriverId={session.selectedDriverId}
                  cameraMode={session.cameraMode}
                  onSelectDriver={(id) => setSession((p) => ({ ...p, selectedDriverId: id }))}
                />
              )}

              {/* Player Cars Pit Wall */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {session.cars
                  .filter((c) => c.isPlayer)
                  .map((c) => (
                    <div key={c.driverId} className="bg-[#12151C] border border-white/10 rounded-lg p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-lg font-bold uppercase text-white">
                          P{c.position} · {c.driverCode} #{c.number}
                        </span>
                        <span className="font-mono text-xs text-zinc-300">{c.speedKmh} km/h</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-center bg-[#0B0D10] rounded p-2">
                        <div>
                          <div className="text-zinc-500">PNEU</div>
                          <div className={c.tireHealth < 35 ? 'text-red-400 font-bold' : 'text-white'}>
                            {Math.round(c.tireHealth)}% {TIRE_INFO[c.compound].short}
                          </div>
                        </div>
                        <div>
                          <div className="text-zinc-500">ERS</div>
                          <div className="text-sky-400">{Math.round(c.ers)}%</div>
                        </div>
                        <div>
                          <div className="text-zinc-500">PITS</div>
                          <div className="text-white">{c.pitStops}</div>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        {(['conserve', 'balanced', 'push', 'attack'] as PaceMode[]).map((pm) => (
                          <button
                            key={pm}
                            type="button"
                            onClick={() => updateLiveCar(c.driverId, { paceMode: pm })}
                            className={`flex-1 py-1 rounded text-[10px] font-mono ${
                              c.paceMode === pm ? 'bg-[#E11D2E] text-white' : 'bg-white/5 text-zinc-400'
                            }`}
                          >
                            {pm === 'conserve' ? 'CONS' : pm === 'balanced' ? 'EQ' : pm === 'push' ? 'FORÇ' : 'ATQ'}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-1.5 items-center">
                        <select
                          value={c.nextCompound}
                          onChange={(e) => updateLiveCar(c.driverId, { nextCompound: e.target.value as TireCompound })}
                          className="flex-1 bg-[#0B0D10] border border-white/15 rounded px-2 py-1 text-[11px] text-white"
                        >
                          {(['soft', 'medium', 'hard', 'inter', 'wet'] as TireCompound[]).map((comp) => (
                            <option key={comp} value={comp}>{TIRE_INFO[comp].label}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => updateLiveCar(c.driverId, { pitRequested: !c.pitRequested })}
                          className={`px-3 py-1 rounded text-[11px] font-bold font-mono ${
                            c.pitRequested ? 'bg-amber-500 text-[#0B0D10]' : 'bg-white/10 hover:bg-white/20 text-white'
                          }`}
                        >
                          {c.pitRequested ? 'BOX!' : 'PIT'}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Apex AI Multi-Channel Radio */}
            <div className="xl:col-span-3 bg-[#12151C] border border-white/10 rounded-lg p-3.5 flex flex-col max-h-[560px]">
              <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
                <span className="font-display text-lg uppercase font-bold text-white flex items-center gap-1.5">
                  <Radio className="w-4 h-4 text-[#E11D2E]" /> Rádio IA
                </span>
                <select
                  value={radioChannel}
                  onChange={(e) => setRadioChannel(e.target.value as typeof radioChannel)}
                  className="bg-[#0B0D10] border border-white/15 rounded px-2 py-1 text-[10px] text-white"
                >
                  <option value="engineer">Engenheiro</option>
                  <option value="driver">Piloto</option>
                  <option value="strategy">Estratégia</option>
                  <option value="technical">Técnico</option>
                </select>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs">
                {session.radioLog.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded p-2.5 border ${
                      m.channel === 'principal'
                        ? 'bg-[#E11D2E]/15 border-[#E11D2E]/40'
                        : m.tone === 'warn'
                        ? 'bg-amber-950/30 border-amber-500/30'
                        : m.tone === 'critical'
                        ? 'bg-red-950/35 border-red-500/35'
                        : 'bg-[#0B0D10] border-white/10'
                    }`}
                  >
                    <div className="flex justify-between text-[10px] font-mono text-zinc-400 mb-0.5">
                      <span>{m.senderLabel}</span>
                      <span>V{m.lap} · {m.timestamp}</span>
                    </div>
                    <p className="text-zinc-200 leading-snug">{m.text}</p>
                  </div>
                ))}
              </div>

              {radioError && <div className="text-[11px] text-amber-400 mt-1.5">{radioError}</div>}

              <div className="flex gap-1.5 mt-2 pt-2 border-t border-white/10">
                <input
                  value={radioInput}
                  onChange={(e) => setRadioInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendRadio()}
                  placeholder="Perguntar ao muro..."
                  className="flex-1 bg-[#0B0D10] border border-white/15 rounded px-2.5 py-1.5 text-xs text-white focus:border-[#E11D2E] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={radioLoading}
                  onClick={handleSendRadio}
                  className="px-2.5 py-1.5 bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-50 rounded text-white"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 6: POST-RACE DEBRIEF & AI PRESS CONFERENCE */}
      {session.phase === 'post_race' && session.finalResults && (
        <div className="space-y-5">
          {/* Podium */}
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-6 h-6 text-amber-400" />
                <h2 className="font-display text-3xl uppercase font-bold text-white">
                  Pódio — {circuit.gpName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onFinishRace(session.finalResults!, poleDriverId)}
                className="px-5 py-2.5 bg-[#E11D2E] hover:bg-[#c81827] text-white font-display text-lg uppercase font-bold rounded"
              >
                Concluir Etapa & Avançar
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {session.finalResults.slice(0, 3).map((r, i) => {
                const drv = save.drivers.find((d) => d.id === r.driverId);
                const team = save.teams.find((t) => t.id === r.teamId);
                return (
                  <div key={r.driverId} className="bg-[#0B0D10] border border-white/10 rounded-lg p-4 text-center">
                    <div className="font-mono text-xs text-amber-400">P{i + 1} · +{r.points} PTS</div>
                    <div className="font-display text-2xl font-bold uppercase text-white mt-1">{drv?.name}</div>
                    <div className="text-xs text-zinc-400">{team?.name}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Full Results */}
            <div className="lg:col-span-7 bg-[#12151C] border border-white/10 rounded-lg overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] font-mono uppercase text-zinc-500 text-left">
                    <th className="py-2.5 px-3">Pos</th>
                    <th className="py-2.5 px-3">Piloto</th>
                    <th className="py-2.5 px-3">Equipe</th>
                    <th className="py-2.5 px-3">Pits</th>
                    <th className="py-2.5 px-3">Gap</th>
                    <th className="py-2.5 px-3 text-right">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  {session.finalResults.map((r) => {
                    const drv = save.drivers.find((d) => d.id === r.driverId);
                    const team = save.teams.find((t) => t.id === r.teamId);
                    return (
                      <tr key={r.driverId} className={team?.isPlayer ? 'bg-[#E11D2E]/12' : ''}>
                        <td className="py-2 px-3 font-bold text-white">{r.status === 'DNF' ? 'DNF' : `P${r.position}`}</td>
                        <td className="py-2 px-3 font-sans font-semibold text-white">{drv?.name}</td>
                        <td className="py-2 px-3 font-sans text-zinc-400">{team?.shortName}</td>
                        <td className="py-2 px-3 text-zinc-300">{r.pitStops}</td>
                        <td className="py-2 px-3 text-zinc-300">{r.status === 'DNF' ? 'Abandono' : formatGap(r.gapToLeaderSec)}</td>
                        <td className="py-2 px-3 text-right text-white font-bold">{r.points}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Post-Race AI Analyst + Press Conference */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-violet-400" />
                    <h3 className="font-display text-xl uppercase font-bold text-white">Analista de Dados (IA)</h3>
                  </div>
                  <button
                    type="button"
                    disabled={analystLoading}
                    onClick={handleGenerateAnalystReport}
                    className="px-3 py-1 bg-violet-600/25 hover:bg-violet-600/40 border border-violet-500/40 text-violet-200 disabled:opacity-50 text-[11px] font-semibold rounded"
                  >
                    {analystLoading ? 'Analisando...' : 'Gerar Relatório'}
                  </button>
                </div>
                {analystError && <div className="text-xs text-amber-400 bg-amber-950/30 rounded p-2.5">{analystError}</div>}
                {!analystReport ? (
                  <p className="text-xs text-zinc-400">
                    Solicite uma análise pós-corrida baseada nos resultados reais, ritmo e paradas da {pt.name}.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {analystReport.map((item, idx) => (
                      <div key={idx} className="bg-[#0B0D10] border border-white/10 rounded p-3 space-y-1 text-xs">
                        <div className="font-semibold text-white">{item.title}</div>
                        <p className="text-zinc-300">{item.summary}</p>
                        <div className="text-[11px] text-violet-300">Próximo passo: {item.suggestedAction}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-3">
                <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                  <Mic className="w-4 h-4 text-[#E11D2E]" />
                  <h3 className="font-display text-xl uppercase font-bold text-white">Coletiva Pós-Corrida</h3>
                </div>

                {prError && <div className="text-xs text-amber-400 bg-amber-950/30 rounded p-2.5">{prError}</div>}

                {!prQuestion ? (
                  <div className="space-y-3 py-4 text-center">
                    <p className="text-xs text-zinc-400">
                      Responda à imprensa sobre o resultado da {pt.name} (simulação ficcional com impacto em moral, diretoria e reputação).
                    </p>
                    <button
                      type="button"
                      disabled={prLoading}
                      onClick={handleGeneratePostRaceQuestion}
                      className="px-4 py-2 bg-white text-[#0B0D10] hover:bg-zinc-200 disabled:opacity-50 text-xs font-semibold rounded"
                    >
                      {prLoading ? 'Chamando jornalista...' : 'Iniciar Coletiva'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="text-[10px] font-mono uppercase text-zinc-400">
                      {prQuestion.outlet} · {prQuestion.reporter}
                    </div>
                    <p className="text-sm text-white font-medium border-l-2 border-[#E11D2E] pl-2.5">
                      “{prQuestion.question}”
                    </p>
                    {!prEval ? (
                      <>
                        <textarea
                          value={prAnswer}
                          onChange={(e) => setPrAnswer(e.target.value)}
                          rows={3}
                          placeholder="Sua declaração oficial..."
                          className="w-full bg-[#0B0D10] border border-white/15 rounded p-2.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          disabled={prLoading || !prAnswer.trim()}
                          onClick={handleSendPostRaceAnswer}
                          className="w-full py-2 bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-50 text-white text-xs font-semibold rounded"
                        >
                          {prLoading ? 'Avaliando...' : 'Publicar Resposta'}
                        </button>
                      </>
                    ) : (
                      <div className="bg-[#0B0D10] border border-white/10 rounded p-3 text-xs space-y-2">
                        <div className="font-bold text-white">{prEval.headline}</div>
                        <p className="text-zinc-300">{prEval.reaction}</p>
                        <div className="text-[10px] font-mono text-emerald-400">
                          Impactos aplicados: Rep {prEval.reputationDelta >= 0 ? `+${prEval.reputationDelta}` : prEval.reputationDelta} · Moral {prEval.moraleDelta >= 0 ? `+${prEval.moraleDelta}` : prEval.moraleDelta} · Diretoria {prEval.boardDelta >= 0 ? `+${prEval.boardDelta}` : prEval.boardDelta}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
