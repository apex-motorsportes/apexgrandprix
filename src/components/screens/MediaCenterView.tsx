import { useState } from 'react';
import { Briefcase, Handshake, Mic, Send, Sparkles, UserCheck, Wrench } from 'lucide-react';
import { aiClient, AIInterviewEvaluation, AIInterviewQuestion } from '../../engine/aiClient';
import { buildCareerAIContext } from '../../engine/aiContext';
import { getPlayerTeam, getSortedConstructors } from '../../engine/career';
import { AIMeetingOutcome, AIMeetingResponse } from '../../types/ai';
import { InterviewRecord, SaveState } from '../../types/game';

interface MediaCenterViewProps {
  save: SaveState;
  onRecordInterview: (
    record: Omit<InterviewRecord, 'id' | 'season' | 'round' | 'dateLabel'>,
    articleBody: string
  ) => void;
  onApplyMeetingOutcome?: (outcome: AIMeetingOutcome, participant: string) => void;
}

type MeetingType = 'piloto' | 'engenheiro' | 'patrocinador' | 'diretoria';

const MEETING_CARDS: { id: MeetingType; label: string; desc: string; icon: typeof Wrench }[] = [
  { id: 'piloto', label: 'Reunião com Piloto', desc: 'Moral, expectativas, acerto e futuro no cockpit.', icon: UserCheck },
  { id: 'engenheiro', label: 'Engenheiro Chefe', desc: 'Prioridades de P&D, limitações e direção técnica.', icon: Wrench },
  { id: 'patrocinador', label: 'Patrocinador', desc: 'Metas de exposição, confiança e retorno comercial.', icon: Handshake },
  { id: 'diretoria', label: 'Diretoria Executiva', desc: 'Orçamento, cobranças e visão de longo prazo.', icon: Briefcase },
];

export function MediaCenterView({ save, onRecordInterview, onApplyMeetingOutcome }: MediaCenterViewProps) {
  const pt = getPlayerTeam(save);
  const pos = getSortedConstructors(save).findIndex((t) => t.id === pt.id) + 1;
  const round = save.calendar[save.currentRound - 1];
  const circuit = save.circuits.find((c) => c.id === round?.circuitId) || save.circuits[0];

  const [tab, setTab] = useState<'press' | 'meetings'>('press');

  // Press Conference State
  const [question, setQuestion] = useState<AIInterviewQuestion | null>(null);
  const [answer, setAnswer] = useState('');
  const [evaluation, setEvaluation] = useState<AIInterviewEvaluation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Team Meeting State
  const [meetingType, setMeetingType] = useState<MeetingType | null>(null);
  const [meeting, setMeeting] = useState<AIMeetingResponse | null>(null);
  const [meetingOutcome, setMeetingOutcome] = useState<AIMeetingOutcome | null>(null);
  const [meetingLoading, setMeetingLoading] = useState(false);
  const [meetingError, setMeetingError] = useState<string | null>(null);

  const buildContext = () => ({
    teamName: pt.name,
    principalName: pt.principalName,
    season: save.season,
    round: save.currentRound,
    gpName: circuit.gpName,
    constructorPos: pos,
    teamPoints: pt.seasonPoints,
    boardConfidence: pt.boardConfidence,
    reputation: pt.reputation,
    recentDecisions: save.rememberedDecisions.slice(0, 3),
    drivers: save.drivers
      .filter((d) => d.contract?.teamId === pt.id)
      .map((d) => `${d.name} (${d.seasonPoints} pts)`),
  });

  const handleRequestQuestion = async () => {
    setLoading(true);
    setError(null);
    setEvaluation(null);
    setAnswer('');
    try {
      const q = await aiClient.generateInterviewQuestion(buildContext());
      setQuestion(q);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar pergunta de imprensa.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendAnswer = async () => {
    if (!question || !answer.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const ev = await aiClient.evaluateInterviewAnswer(buildContext(), question.question, answer.trim());
      setEvaluation(ev);
      onRecordInterview(
        {
          stage: 'media_center',
          outlet: question.outlet,
          reporter: question.reporter,
          question: question.question,
          answer: answer.trim(),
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
      setError(err instanceof Error ? err.message : 'Erro ao avaliar sua resposta.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartMeeting = async (type: MeetingType) => {
    setMeetingType(type);
    setMeeting(null);
    setMeetingOutcome(null);
    setMeetingError(null);
    setMeetingLoading(true);
    try {
      const res = await aiClient.startMeeting(type, buildCareerAIContext(save));
      setMeeting(res);
    } catch (err) {
      setMeetingError(err instanceof Error ? err.message : 'Falha ao iniciar reunião.');
    } finally {
      setMeetingLoading(false);
    }
  };

  const handleResolveMeeting = async (optionLabel: string) => {
    if (!meetingType || !meeting) return;
    setMeetingLoading(true);
    setMeetingError(null);
    try {
      const res = await aiClient.resolveMeeting(
        meetingType,
        buildCareerAIContext(save),
        meeting.question,
        optionLabel
      );
      setMeetingOutcome(res);
      onApplyMeetingOutcome?.(res, meeting.participant);
    } catch (err) {
      setMeetingError(err instanceof Error ? err.message : 'Falha ao concluir reunião.');
    } finally {
      setMeetingLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-panel-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
            Imprensa & Bastidores · IA em Português
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
            Sala de Mídia & Reuniões
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Diálogos ficcionais simulados com consequências reais em reputação, moral da equipe, diretoria e fãs.
          </p>
        </div>

        <div className="flex bg-[#12151C] border border-white/10 rounded p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('press')}
            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
              tab === 'press' ? 'bg-[#E11D2E] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Coletivas de Imprensa
          </button>
          <button
            type="button"
            onClick={() => setTab('meetings')}
            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
              tab === 'meetings' ? 'bg-[#E11D2E] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Reuniões de Equipe
          </button>
        </div>
      </div>

      {tab === 'press' ? (
        <>
          {error && (
            <div className="bg-amber-950/30 border border-amber-500/30 text-amber-300 text-sm rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          {/* Active Interview Panel */}
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-4">
            {!question ? (
              <div className="text-center py-8 space-y-3">
                <Sparkles className="w-7 h-7 text-[#E11D2E] mx-auto" />
                <div className="font-display text-2xl uppercase font-semibold text-white">
                  Pronto para falar com a imprensa?
                </div>
                <p className="text-sm text-zinc-400 max-w-lg mx-auto">
                  Um jornalista especializado fará uma pergunta contextualizada sobre o momento atual da {pt.name} na etapa de {circuit.city}.
                </p>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleRequestQuestion}
                  className="px-5 py-2.5 bg-white text-[#0B0D10] hover:bg-zinc-200 disabled:opacity-50 text-sm font-semibold rounded inline-flex items-center gap-2"
                >
                  <Mic className="w-4 h-4" /> {loading ? 'Gerando pergunta...' : 'Receber Pergunta'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <div>
                    <span className="text-xs font-mono uppercase text-[#E11D2E]">{question.outlet}</span>
                    <span className="text-xs text-zinc-400 ml-2">Repórter: {question.reporter}</span>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-500 uppercase">Simulação Ficcional</span>
                </div>

                <blockquote className="text-lg text-white font-medium leading-relaxed pl-3 border-l-2 border-[#E11D2E]">
                  “{question.question}”
                </blockquote>

                {!evaluation ? (
                  <div className="space-y-2.5">
                    <textarea
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      rows={3}
                      placeholder="Digite sua resposta oficial como chefe da equipe..."
                      className="w-full bg-[#0B0D10] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={loading || !answer.trim()}
                        onClick={handleSendAnswer}
                        className="px-4 py-2 bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-50 text-white text-sm font-semibold rounded flex items-center gap-2"
                      >
                        <Send className="w-4 h-4" /> {loading ? 'Avaliando repercussão...' : 'Responder Imprensa'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#0B0D10] border border-white/10 rounded-lg p-4 space-y-3">
                    <div className="font-display text-xl uppercase font-bold text-white">{evaluation.headline}</div>
                    <p className="text-sm text-zinc-300">{evaluation.reaction}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10">
                      {[
                        { label: 'Reputação', val: evaluation.reputationDelta },
                        { label: 'Moral Equipe', val: evaluation.moraleDelta },
                        { label: 'Diretoria', val: evaluation.boardDelta },
                        { label: 'Base de Fãs', val: evaluation.fanbaseDelta },
                      ].map((d) => (
                        <div key={d.label} className="bg-[#12151C] rounded p-2 text-center">
                          <div className="text-[10px] font-mono uppercase text-zinc-500">{d.label}</div>
                          <div
                            className={`text-sm font-mono font-bold ${
                              d.val > 0 ? 'text-emerald-400' : d.val < 0 ? 'text-red-400' : 'text-zinc-400'
                            }`}
                          >
                            {d.val > 0 ? `+${d.val}` : d.val}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={handleRequestQuestion}
                        className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-medium rounded"
                      >
                        Nova Pergunta
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Interview Archive */}
          <div className="space-y-3">
            <h2 className="font-display text-xl uppercase font-semibold text-white">Arquivo de Entrevistas</h2>
            {save.interviews.length === 0 ? (
              <p className="text-sm text-zinc-500 bg-[#12151C] border border-white/10 rounded-lg p-5">
                Nenhuma coletiva registrada ainda nesta carreira.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {save.interviews.map((item) => (
                  <div key={item.id} className="bg-[#12151C] border border-white/10 rounded-lg p-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                      <span>{item.outlet} · {item.dateLabel}</span>
                      <span>T{item.season} R{item.round}</span>
                    </div>
                    <div className="font-display text-lg uppercase font-semibold text-white">{item.headline}</div>
                    <p className="text-xs text-zinc-400 line-clamp-2">“{item.question}”</p>
                    <p className="text-xs text-zinc-200 bg-[#0B0D10] rounded px-2.5 py-1.5">Resposta: {item.answer}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="space-y-5">
          {/* Meeting Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {MEETING_CARDS.map((mc) => {
              const Icon = mc.icon;
              const active = meetingType === mc.id;
              return (
                <button
                  key={mc.id}
                  type="button"
                  disabled={meetingLoading}
                  onClick={() => handleStartMeeting(mc.id)}
                  className={`text-left p-4 rounded-lg border transition-all disabled:opacity-50 ${
                    active
                      ? 'bg-[#171B24] border-[#E11D2E]'
                      : 'bg-[#12151C] border-white/10 hover:border-white/25'
                  }`}
                >
                  <Icon className={`w-5 h-5 mb-2 ${active ? 'text-[#E11D2E]' : 'text-zinc-400'}`} />
                  <div className="font-display text-xl uppercase font-bold text-white leading-tight">{mc.label}</div>
                  <p className="text-xs text-zinc-400 mt-1">{mc.desc}</p>
                </button>
              );
            })}
          </div>

          {meetingError && (
            <div className="bg-amber-950/30 border border-amber-500/30 text-amber-300 text-sm rounded-lg px-4 py-3">
              {meetingError}
            </div>
          )}

          {/* Active Meeting Room */}
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-4">
            {meetingLoading && !meeting && (
              <div className="text-center py-10 text-sm text-zinc-400 font-mono">
                Preparando pauta da reunião com dados reais da {pt.name}...
              </div>
            )}

            {!meetingLoading && !meeting && (
              <div className="text-center py-10 space-y-2">
                <Briefcase className="w-7 h-7 text-[#E11D2E] mx-auto" />
                <div className="font-display text-2xl uppercase font-semibold text-white">
                  Convoque uma reunião privada
                </div>
                <p className="text-sm text-zinc-400 max-w-md mx-auto">
                  Escolha um interlocutor acima para discutir os desafios reais da temporada {save.season}. Suas decisões terão impacto imediato nos indicadores da equipe.
                </p>
              </div>
            )}

            {meeting && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <div>
                    <div className="font-display text-2xl uppercase font-bold text-white leading-none">
                      {meeting.participant}
                    </div>
                    <div className="text-xs font-mono text-[#E11D2E] mt-0.5">{meeting.roleTitle}</div>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-500 uppercase">Reunião Simulada</span>
                </div>

                <p className="text-sm text-zinc-300 leading-relaxed">{meeting.opening}</p>
                <blockquote className="text-base text-white font-medium pl-3 border-l-2 border-[#E11D2E]">
                  “{meeting.question}”
                </blockquote>

                {!meetingOutcome ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2">
                    {meeting.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={meetingLoading}
                        onClick={() => handleResolveMeeting(opt.label)}
                        className="text-left p-3.5 rounded-lg bg-[#0B0D10] border border-white/15 hover:border-[#E11D2E] disabled:opacity-50 transition-colors"
                      >
                        <div className="text-sm font-semibold text-white">{opt.label}</div>
                        <div className="text-[11px] text-zinc-400 mt-1">{opt.hint}</div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="bg-[#0B0D10] border border-white/10 rounded-lg p-4 space-y-3">
                    <div className="font-display text-xl uppercase font-bold text-white">{meetingOutcome.headline}</div>
                    <p className="text-sm text-zinc-300">{meetingOutcome.response}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10">
                      {[
                        { label: 'Moral Equipe', val: meetingOutcome.moraleDelta },
                        { label: 'Diretoria', val: meetingOutcome.boardDelta },
                        { label: 'Reputação', val: meetingOutcome.reputationDelta },
                        { label: 'Base de Fãs', val: meetingOutcome.fanbaseDelta },
                      ].map((d) => (
                        <div key={d.label} className="bg-[#12151C] rounded p-2 text-center">
                          <div className="text-[10px] font-mono uppercase text-zinc-500">{d.label}</div>
                          <div
                            className={`text-sm font-mono font-bold ${
                              d.val > 0 ? 'text-emerald-400' : d.val < 0 ? 'text-red-400' : 'text-zinc-400'
                            }`}
                          >
                            {d.val > 0 ? `+${d.val}` : d.val}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => meetingType && handleStartMeeting(meetingType)}
                        className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-medium rounded"
                      >
                        Nova Reunião
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

