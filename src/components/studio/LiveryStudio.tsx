import { useState } from 'react';
import { Copy, Palette, Save, Sparkles, Trash2 } from 'lucide-react';
import { LIVERY_COLORS, LIVERY_FINISHES, LIVERY_PATTERNS } from '../../data/universe';
import { aiClient } from '../../engine/aiClient';
import { AILiveryConcept } from '../../types/ai';
import { SavedLiveryPreset, TeamLivery } from '../../types/game';
import { Car3DViewport } from './Car3DViewport';

interface LiveryStudioProps {
  livery: TeamLivery;
  teamName: string;
  teamShort: string;
  carNumber?: number;
  savedPresets?: SavedLiveryPreset[];
  onChange?: (next: TeamLivery) => void;
  onApply?: (next: TeamLivery) => void;
  onSavePreset?: (name: string, livery: TeamLivery) => void;
  onDeletePreset?: (presetId: string) => void;
  embedded?: boolean;
}

export function LiveryStudio({
  livery: initialLivery,
  teamName,
  teamShort,
  carNumber = 1,
  savedPresets = [],
  onChange,
  onApply,
  onSavePreset,
  onDeletePreset,
  embedded = false,
}: LiveryStudioProps) {
  const [draft, setDraft] = useState<TeamLivery>(initialLivery);
  const [presetName, setPresetName] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [concepts, setConcepts] = useState<AILiveryConcept[]>([]);
  const [activeRationale, setActiveRationale] = useState<string | null>(null);

  const update = (patch: Partial<TeamLivery>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    onChange?.(next);
  };

  const applyConcept = (c: AILiveryConcept) => {
    const next: TeamLivery = {
      primaryColor: c.primaryColor,
      secondaryColor: c.secondaryColor,
      accentColor: c.accentColor,
      gradientColor: c.gradientColor,
      useGradient: c.useGradient,
      pattern: c.pattern,
      finish: c.finish,
      frontWingStyle: c.frontWingStyle,
      rearWingStyle: c.rearWingStyle,
      numberPlacement: c.numberPlacement,
      sponsorPanelText: c.sponsorPanelText,
    };
    setDraft(next);
    onChange?.(next);
    setActiveRationale(`${c.conceptName}: ${c.rationale}`);
  };

  const handleGenerateConcepts = async () => {
    if (!aiPrompt.trim()) {
      setAiError('Descreva o visual desejado (ex.: "agressivo, preto fosco, vermelho e detalhes brancos futuristas").');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    setConcepts([]);
    setActiveRationale(null);
    try {
      const list = await aiClient.designLiveryConcepts(aiPrompt.trim(), teamName);
      if (list.length > 0) {
        setConcepts(list);
        applyConcept(list[0]);
      } else {
        const single = await aiClient.designLivery(aiPrompt.trim(), teamName);
        setConcepts([single]);
        applyConcept(single);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao consultar o assistente de design IA.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSavePreset = () => {
    if (!onSavePreset) return;
    const name = presetName.trim() || `${teamShort} Custom ${savedPresets.length + 1}`;
    onSavePreset(name, draft);
    setPresetName('');
  };

  const ColorRow = ({ label, value, onSelect }: { label: string; value: string; onSelect: (hex: string) => void }) => (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono">{label}</span>
        <span className="text-[11px] font-mono text-zinc-300">{value.toUpperCase()}</span>
      </div>
      <div className="flex flex-wrap gap-1.5 items-center">
        {LIVERY_COLORS.map((c) => (
          <button
            key={c.hex}
            type="button"
            title={c.name}
            onClick={() => onSelect(c.hex)}
            className={`w-6 h-6 rounded border transition-transform ${
              value.toLowerCase() === c.hex.toLowerCase()
                ? 'border-white scale-110 ring-1 ring-[#E11D2E]'
                : 'border-white/15 hover:scale-105'
            }`}
            style={{ backgroundColor: c.hex }}
          />
        ))}
        <input
          type="color"
          value={value}
          onChange={(e) => onSelect(e.target.value)}
          className="w-6 h-6 rounded border border-white/20 bg-transparent cursor-pointer"
          aria-label={label}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-5 animate-panel-in">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E11D2E]">
              Estúdio 3D Reconstruído · Monoposto 2026
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
              Personalização do Carro
            </h1>
            <p className="text-sm text-zinc-400 mt-0.5">
              Geometria 3D refinada com edição ao vivo e 3 propostas simultâneas do Assistente IA.
            </p>
          </div>
          {onApply && (
            <button
              type="button"
              onClick={() => onApply(draft)}
              className="px-4 py-2 bg-[#E11D2E] hover:bg-[#c81827] text-white text-sm font-semibold rounded transition-colors flex items-center gap-2 self-start sm:self-auto"
            >
              <Save className="w-4 h-4" /> Aplicar no Carro Oficial
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 space-y-4">
          <Car3DViewport
            livery={draft}
            carNumber={carNumber}
            teamShort={teamShort}
            heightClass={embedded ? 'h-[350px] sm:h-[420px]' : 'h-[430px] sm:h-[530px]'}
          />

          {/* AI Design Assistant — 3 Distinct Editable Concepts */}
          <div className="bg-[#12151C] border border-white/10 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#E11D2E]" />
                <span className="font-display text-lg uppercase font-semibold text-white">
                  Assistente de Design IA (3 Propostas)
                </span>
              </div>
              <span className="text-[10px] font-mono uppercase text-zinc-500">Gemini</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerateConcepts()}
                placeholder="Ex.: Carro agressivo, preto, vermelho e detalhes brancos futuristas"
                className="flex-1 bg-[#0B0D10] border border-white/12 rounded px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E11D2E]"
              />
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleGenerateConcepts}
                className="px-4 py-2 bg-white text-[#0B0D10] hover:bg-zinc-200 disabled:opacity-50 text-sm font-semibold rounded transition-colors whitespace-nowrap"
              >
                {aiLoading ? 'Gerando 3 conceitos...' : 'Gerar Propostas'}
              </button>
            </div>

            {aiError && (
              <p className="text-xs text-amber-400 bg-amber-950/30 border border-amber-500/25 rounded px-3 py-2">
                {aiError}
              </p>
            )}

            {concepts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                {concepts.map((c, idx) => (
                  <button
                    key={`${c.conceptName}_${idx}`}
                    type="button"
                    onClick={() => applyConcept(c)}
                    className="text-left p-2.5 rounded border border-white/12 bg-[#0B0D10] hover:border-[#E11D2E] transition-colors space-y-1.5"
                  >
                    <div className="flex gap-1">
                      <span className="w-4 h-3 rounded-sm" style={{ backgroundColor: c.primaryColor }} />
                      <span className="w-4 h-3 rounded-sm" style={{ backgroundColor: c.secondaryColor }} />
                      <span className="w-4 h-3 rounded-sm" style={{ backgroundColor: c.accentColor }} />
                    </div>
                    <div className="text-xs font-semibold text-white truncate">{c.conceptName}</div>
                    <div className="text-[10px] text-zinc-500 uppercase font-mono">{c.finish} · {c.pattern}</div>
                  </button>
                ))}
              </div>
            )}

            {activeRationale && (
              <p className="text-xs text-emerald-300 bg-emerald-950/25 border border-emerald-500/25 rounded px-3 py-2">
                {activeRationale}
              </p>
            )}
          </div>
        </div>

        {/* Manual Controls */}
        <div className="xl:col-span-5 bg-[#12151C] border border-white/10 rounded-lg p-4 space-y-4">
          <div className="flex items-center gap-2 border-b border-white/10 pb-2.5">
            <Palette className="w-4 h-4 text-[#E11D2E]" />
            <h2 className="font-display text-lg uppercase font-semibold text-white">Especificações de Pintura</h2>
          </div>

          <div className="space-y-3.5">
            <ColorRow label="Cor Principal" value={draft.primaryColor} onSelect={(hex) => update({ primaryColor: hex })} />
            <ColorRow label="Cor Secundária" value={draft.secondaryColor} onSelect={(hex) => update({ secondaryColor: hex })} />
            <ColorRow label="Cor de Destaque" value={draft.accentColor} onSelect={(hex) => update({ accentColor: hex })} />

            <div className="pt-1 border-t border-white/10">
              <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer mb-2">
                <span>Ativar transição em degradê na carroceria</span>
                <input
                  type="checkbox"
                  checked={draft.useGradient}
                  onChange={(e) => update({ useGradient: e.target.checked })}
                  className="accent-[#E11D2E] w-4 h-4"
                />
              </label>
              {draft.useGradient && (
                <ColorRow label="Cor Intermediária" value={draft.gradientColor} onSelect={(hex) => update({ gradientColor: hex })} />
              )}
            </div>

            <div>
              <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono block mb-1.5">Padrão Gráfico</span>
              <div className="grid grid-cols-2 gap-1.5">
                {LIVERY_PATTERNS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => update({ pattern: p.id })}
                    className={`text-left px-2.5 py-2 rounded border text-xs transition-colors ${
                      draft.pattern === p.id
                        ? 'border-[#E11D2E] bg-[#E11D2E]/15 text-white'
                        : 'border-white/10 bg-[#0B0D10] text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    <div className="font-semibold">{p.label}</div>
                    <div className="text-[10px] text-zinc-500 truncate">{p.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono block mb-1">Acabamento</span>
                <select
                  value={draft.finish}
                  onChange={(e) => update({ finish: e.target.value as TeamLivery['finish'] })}
                  className="w-full bg-[#0B0D10] border border-white/12 rounded px-2.5 py-2 text-xs text-white focus:border-[#E11D2E] focus:outline-none"
                >
                  {LIVERY_FINISHES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono block mb-1">Número</span>
                <select
                  value={draft.numberPlacement}
                  onChange={(e) => update({ numberPlacement: e.target.value as TeamLivery['numberPlacement'] })}
                  className="w-full bg-[#0B0D10] border border-white/12 rounded px-2.5 py-2 text-xs text-white focus:border-[#E11D2E] focus:outline-none"
                >
                  <option value="nose_and_fin">Bico & Barbatana</option>
                  <option value="side_large">Lateral Grande</option>
                  <option value="minimal_nose">Minimalista</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono block mb-1">Asa Dianteira</span>
                <select
                  value={draft.frontWingStyle}
                  onChange={(e) => update({ frontWingStyle: e.target.value as TeamLivery['frontWingStyle'] })}
                  className="w-full bg-[#0B0D10] border border-white/12 rounded px-2.5 py-2 text-xs text-white focus:border-[#E11D2E] focus:outline-none"
                >
                  <option value="classic">Clássica (Carbono)</option>
                  <option value="contrast">Contraste Secundário</option>
                  <option value="accent_tips">Pontas em Destaque</option>
                </select>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono block mb-1">Asa Traseira</span>
                <select
                  value={draft.rearWingStyle}
                  onChange={(e) => update({ rearWingStyle: e.target.value as TeamLivery['rearWingStyle'] })}
                  className="w-full bg-[#0B0D10] border border-white/12 rounded px-2.5 py-2 text-xs text-white focus:border-[#E11D2E] focus:outline-none"
                >
                  <option value="dark_carbon">Carbono Escuro</option>
                  <option value="primary_solid">Cor Principal</option>
                  <option value="accent_band">Faixa Destaque</option>
                </select>
              </div>
            </div>

            <div>
              <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono block mb-1">Texto do Sidepod (Patrocinador)</span>
              <input
                type="text"
                maxLength={14}
                value={draft.sponsorPanelText}
                onChange={(e) => update({ sponsorPanelText: e.target.value })}
                className="w-full bg-[#0B0D10] border border-white/12 rounded px-3 py-1.5 text-sm font-mono uppercase text-white focus:border-[#E11D2E] focus:outline-none"
              />
            </div>

            {onSavePreset && (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono block">Biblioteca de Pinturas</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="Nome do preset..."
                    className="flex-1 bg-[#0B0D10] border border-white/12 rounded px-2.5 py-1.5 text-xs text-white focus:border-[#E11D2E] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSavePreset}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs rounded font-medium flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" /> Salvar
                  </button>
                </div>
                {savedPresets.length > 0 && (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {savedPresets.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-2 bg-[#0B0D10] border border-white/10 rounded px-2.5 py-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDraft({ ...p.livery });
                            onChange?.({ ...p.livery });
                          }}
                          className="flex items-center gap-2 text-left flex-1 min-w-0"
                        >
                          <span className="flex gap-0.5 shrink-0">
                            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: p.livery.primaryColor }} />
                            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: p.livery.accentColor }} />
                          </span>
                          <span className="text-xs text-zinc-200 truncate">{p.name}</span>
                        </button>
                        {onDeletePreset && (
                          <button
                            type="button"
                            onClick={() => onDeletePreset(p.id)}
                            className="text-zinc-500 hover:text-red-400 p-1"
                            title="Excluir preset"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
