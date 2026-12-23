import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Brain,
  Check,
  Compass,
  Filter,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import { aiClient } from '../../engine/aiClient';
import { buildCareerAIContext } from '../../engine/aiContext';
import { getPlayerTeam } from '../../engine/career';
import { AIPriority, AIRecommendation, AISpecialistRole, SPECIALIST_META } from '../../types/ai';
import { NavSection, SaveState } from '../../types/game';

interface IntelligenceCenterProps {
  save: SaveState;
  onNavigate: (section: NavSection) => void;
  onSaveRecommendations: (items: AIRecommendation[]) => void;
  onUpdateStatus: (id: string, status: AIRecommendation['status']) => void;
}

const ROLE_ORDER: AISpecialistRole[] = [
  'engenheiro_corrida',
  'diretor_tecnico',
  'diretor_esportivo',
  'chefe_equipe',
  'analista_desempenho',
];

const ROLE_ICON: Record<AISpecialistRole, typeof Brain> = {
  engenheiro_corrida: Compass,
  diretor_tecnico: Wrench,
  diretor_esportivo: TrendingUp,
  chefe_equipe: ShieldAlert,
  analista_desempenho: Activity,
};

const PRIORITY_STYLE: Record<AIPriority, { label: string; badge: string; border: string }> = {
  critico: {
    label: 'Crítico',
    badge: 'bg-red-500/20 text-red-300 border-red-500/40',
    border: 'border-l-red-500',
  },
  importante: {
    label: 'Importante',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    border: 'border-l-amber-500',
  },
  oportunidade: {
    label: 'Oportunidade',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    border: 'border-l-emerald-500',
  },
  informativo: {
    label: 'Informativo',
    badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    border: 'border-l-sky-500',
  },
};

const SECTION_LABELS: Partial<Record<NavSection, string>> = {
  headquarters: 'Quartel-General',
  team: 'Equipe & Fábrica',
  drivers: 'Pilotos & Mercado',
  development: 'Engenharia & P&D',
  finance: 'Finanças',
  race: 'Fim de Semana',
  media: 'Sala de Mídia',
  calendar: 'Calendário',
  standings: 'Classificação',
  studio_3d: 'Estúdio 3D',
  circuits: 'Circuitos 3D',
};

export function IntelligenceCenter({
  save,
  onNavigate,
  onSaveRecommendations,
  onUpdateStatus,
}: IntelligenceCenterProps) {
  const pt = getPlayerTeam(save);
  const [activeRole, setActiveRole] = useState<AISpecialistRole>('engenheiro_corrida');
  const [customQuestion, setCustomQuestion] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'todas' | AIPriority>('todas');
  const [loadingRole, setLoadingRole] = useState<AISpecialistRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  const history = useMemo(() => (save.aiHistory || []) as AIRecommendation[], [save.aiHistory]);

  const filtered = useMemo(() => {
    return history.filter((item) => {
      if (priorityFilter !== 'todas' && item.priority !== priorityFilter) return false;
      return true;
    });
  }, [history, priorityFilter]);

  const counts = useMemo(() => {
    const c = { todas: history.length, critico: 0, importante: 0, oportunidade: 0, informativo: 0 };
    history.forEach((h) => {
      if (h.priority in c) c[h.priority] += 1;
    });
    return c;
  }, [history]);

  const handleConsult = async (role: AISpecialistRole, askText?: string) => {
    setLoadingRole(role);
    setError(null);
    try {
      const ctx = buildCareerAIContext(save);
      const res = await aiClient.askSpecialist(role, ctx, askText?.trim() || undefined);
      const now = new Date();
      const dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
      const newItems: AIRecommendation[] = res.recommendations.map((rec, i) => ({
        id: `ai_${role}_${Date.now()}_${i}`,
        role,
        priority: rec.priority,
        title: rec.title,
        summary: rec.summary,
        reasoning: rec.reasoning,
        suggestedAction: rec.suggestedAction,
        targetSection: rec.targetSection,
        createdAt: dateStr,
        round: save.currentRound,
        season: save.season,
        status: 'pendente',
      }));
      onSaveRecommendations(newItems);
      if (askText) setCustomQuestion('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível consultar o especialista de IA agora.'
      );
    } finally {
      setLoadingRole(null);
    }
  };

  const activeMeta = SPECIALIST_META[activeRole];
  const ActiveIcon = ROLE_ICON[activeRole];
  const round = save.calendar[Math.max(0, save.currentRound - 1)];
  const circuit = save.circuits.find((c) => c.id === round?.circuitId) || save.circuits[0];

  return (
    <div className="space-y-6 animate-panel-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E] flex items-center gap-1.5">
            <Brain className="w-3.5 h-3.5" /> Inteligência Estratégica · Dados Reais da Carreira
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
            Central de Inteligência
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            5 especialistas analisam os dados reais da {pt.name} para a etapa {save.currentRound}/{save.calendar.length} ({circuit.gpName}).
          </p>
        </div>
        <button
          type="button"
          disabled={loadingRole !== null}
          onClick={() => handleConsult(activeRole)}
          className="px-4 py-2 bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-50 text-white text-sm font-semibold rounded flex items-center gap-2 self-start sm:self-auto"
        >
          {loadingRole === activeRole ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          Gerar Briefing ({activeMeta.short})
        </button>
      </div>

      {/* Specialist Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {ROLE_ORDER.map((role) => {
          const meta = SPECIALIST_META[role];
          const Icon = ROLE_ICON[role];
          const isActive = activeRole === role;
          const isBusy = loadingRole === role;
          return (
            <button
              key={role}
              type="button"
              onClick={() => setActiveRole(role)}
              className={`text-left p-3.5 rounded-lg border transition-all ${
                isActive
                  ? 'bg-[#171B24] border-white/30 shadow-lg'
                  : 'bg-[#12151C] border-white/10 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className="w-8 h-8 rounded flex items-center justify-center"
                  style={{ backgroundColor: `${meta.color}22`, color: meta.color }}
                >
                  {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                </span>
                <span className="text-[10px] font-mono uppercase text-zinc-500">{meta.short}</span>
              </div>
              <div className="font-display text-lg uppercase font-bold text-white leading-tight">
                {meta.name}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">{meta.title}</div>
            </button>
          );
        })}
      </div>

      {/* Active Specialist Consultation Desk */}
      <div className="bg-[#12151C] border border-white/10 rounded-lg p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${activeMeta.color}22`, color: activeMeta.color }}
            >
              <ActiveIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-2xl uppercase font-bold text-white leading-none">
                  {activeMeta.name}
                </h2>
                <span className="text-[10px] font-mono uppercase text-zinc-500">{activeMeta.title}</span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">{activeMeta.focus}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={loadingRole !== null}
            onClick={() => handleConsult(activeRole)}
            className="px-4 py-2 bg-white text-[#0B0D10] hover:bg-zinc-200 disabled:opacity-50 text-xs font-semibold rounded shrink-0"
          >
            {loadingRole === activeRole ? 'Analisando telemetria...' : 'Análise Completa da Equipe'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/10">
          <input
            value={customQuestion}
            onChange={(e) => setCustomQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && customQuestion.trim() && handleConsult(activeRole, customQuestion)}
            placeholder={`Pergunta direta para ${activeMeta.name} (ex: qual peça priorizar antes de ${circuit.city}?)`}
            className="flex-1 bg-[#0B0D10] border border-white/15 rounded px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#E11D2E] focus:outline-none"
          />
          <button
            type="button"
            disabled={loadingRole !== null || !customQuestion.trim()}
            onClick={() => handleConsult(activeRole, customQuestion)}
            className="px-4 py-2 bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-50 text-white text-sm font-semibold rounded flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" /> Consultar
          </button>
        </div>

        {error && (
          <div className="bg-amber-950/35 border border-amber-500/35 text-amber-200 text-xs rounded px-4 py-3">
            <strong>Serviço de IA indisponível:</strong> {error}
          </div>
        )}
      </div>

      {/* Priority Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-mono uppercase text-zinc-400">
          <Filter className="w-3.5 h-3.5" /> Histórico de Recomendações ({filtered.length})
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'todas', label: `Todas (${counts.todas})` },
              { id: 'critico', label: `Crítico (${counts.critico})` },
              { id: 'importante', label: `Importante (${counts.importante})` },
              { id: 'oportunidade', label: `Oportunidade (${counts.oportunidade})` },
              { id: 'informativo', label: `Informativo (${counts.informativo})` },
            ] as { id: 'todas' | AIPriority; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPriorityFilter(tab.id)}
              className={`px-3 py-1 rounded text-[11px] font-mono transition-colors ${
                priorityFilter === tab.id
                  ? 'bg-[#E11D2E] text-white'
                  : 'bg-[#12151C] border border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recommendations Feed */}
      {filtered.length === 0 ? (
        <div className="bg-[#12151C] border border-white/10 rounded-lg p-8 text-center space-y-2">
          <Sparkles className="w-6 h-6 text-[#E11D2E] mx-auto" />
          <div className="font-display text-xl uppercase font-semibold text-white">
            Nenhum parecer registrado neste filtro
          </div>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Selecione um dos especialistas acima e solicite uma análise baseada nos dados reais da temporada {save.season}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filtered.map((rec) => {
            const pStyle = PRIORITY_STYLE[rec.priority] || PRIORITY_STYLE.informativo;
            const roleMeta = SPECIALIST_META[rec.role] || SPECIALIST_META.engenheiro_corrida;
            return (
              <div
                key={rec.id}
                className={`bg-[#12151C] border border-white/10 border-l-4 ${pStyle.border} rounded-lg p-4 space-y-3 flex flex-col justify-between`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: `${roleMeta.color}22`, color: roleMeta.color }}
                      >
                        {roleMeta.short}
                      </span>
                      <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${pStyle.badge}`}>
                        {pStyle.label}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">
                      T{rec.season} · R{rec.round} · {rec.createdAt}
                    </span>
                  </div>

                  <h3 className="font-display text-xl uppercase font-bold text-white leading-snug">
                    {rec.title}
                  </h3>
                  <p className="text-sm text-zinc-200 leading-relaxed">{rec.summary}</p>
                  <p className="text-xs text-zinc-400 bg-[#0B0D10] border border-white/5 rounded p-2.5">
                    <span className="font-mono uppercase text-[10px] text-zinc-500 block mb-0.5">Justificativa Técnica</span>
                    {rec.reasoning}
                  </p>
                  <div className="text-xs text-zinc-300">
                    <strong className="text-white">Ação sugerida:</strong> {rec.suggestedAction}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/10">
                  <div className="flex items-center gap-1.5">
                    {rec.status === 'pendente' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(rec.id, 'aceita')}
                          className="px-2.5 py-1 bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-[11px] font-medium rounded flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Aceitar
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(rec.id, 'recusada')}
                          className="px-2.5 py-1 bg-white/5 hover:bg-white/15 border border-white/15 text-zinc-300 text-[11px] font-medium rounded flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Dispensar
                        </button>
                      </>
                    ) : (
                      <span
                        className={`text-[11px] font-mono uppercase ${
                          rec.status === 'aceita' ? 'text-emerald-400' : 'text-zinc-500'
                        }`}
                      >
                        {rec.status === 'aceita' ? '✓ Parecer aceito' : 'Dispensado'}
                      </span>
                    )}
                  </div>

                  {rec.targetSection && (
                    <button
                      type="button"
                      onClick={() => onNavigate(rec.targetSection!)}
                      className="text-[11px] font-mono text-[#E11D2E] hover:text-white flex items-center gap-1"
                    >
                      Abrir {SECTION_LABELS[rec.targetSection] || 'Tela'} <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
