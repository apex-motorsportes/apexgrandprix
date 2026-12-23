import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-helium';

// Simple per-endpoint throttle to prevent accidental runaway API costs
const lastCallByKey = new Map<string, number>();
function checkRateLimit(key: string, minIntervalMs = 800): boolean {
  const now = Date.now();
  const prev = lastCallByKey.get(key) || 0;
  if (now - prev < minIntervalMs) return false;
  lastCallByKey.set(key, now);
  return true;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY não configurada no servidor. Configure a variável de ambiente GEMINI_API_KEY para ativar os especialistas de IA.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function safeParseJson<T>(text: string | undefined): T {
  if (!text) throw new Error('Resposta vazia do serviço de IA.');
  const trimmed = text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(trimmed) as T;
}

const DESIGN_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    conceptName: { type: 'string' },
    rationale: { type: 'string' },
    primaryColor: { type: 'string' },
    secondaryColor: { type: 'string' },
    accentColor: { type: 'string' },
    gradientColor: { type: 'string' },
    useGradient: { type: 'boolean' },
    pattern: {
      type: 'string',
      enum: ['stripes', 'chevron', 'split', 'wedge', 'wings', 'minimal', 'gradient_flow'],
    },
    finish: {
      type: 'string',
      enum: ['gloss', 'matte', 'metallic', 'satin'],
    },
    frontWingStyle: {
      type: 'string',
      enum: ['classic', 'contrast', 'accent_tips'],
    },
    rearWingStyle: {
      type: 'string',
      enum: ['dark_carbon', 'primary_solid', 'accent_band'],
    },
    numberPlacement: {
      type: 'string',
      enum: ['nose_and_fin', 'side_large', 'minimal_nose'],
    },
    sponsorPanelText: { type: 'string' },
  },
  required: [
    'conceptName',
    'rationale',
    'primaryColor',
    'secondaryColor',
    'accentColor',
    'gradientColor',
    'useGradient',
    'pattern',
    'finish',
    'frontWingStyle',
    'rearWingStyle',
    'numberPlacement',
    'sponsorPanelText',
  ],
};

const SPECIALIST_INSTRUCTIONS: Record<string, string> = {
  engenheiro_corrida:
    'Você é o Engenheiro de Corrida sênior de uma equipe de Fórmula 1. Analise janelas de pit stop, desgaste de pneus, compostos, clima, undercut/overcut e estratégia de corrida usando APENAS os dados fornecidos.',
  diretor_tecnico:
    'Você é o Diretor Técnico responsável por chassi, aerodinâmica, suspensão e unidade de potência 2026 (50/50 ICE/MGU-K e Aerodinâmica Ativa). Identifique fraquezas reais do carro e priorize investimentos de P&D.',
  diretor_esportivo:
    'Você é o Diretor Esportivo da equipe. Analise desempenho da dupla de pilotos, contratos, renovações, oportunidades do mercado e metas esportivas.',
  chefe_equipe:
    'Você é o Conselheiro Executivo do Chefe de Equipe. Avalie saúde financeira, patrocínios, confiança da diretoria, riscos internos e prioridades estratégicas da temporada.',
  analista_desempenho:
    'Você é o Analista de Dados e Telemetria. Compare voltas, setores (S1/S2/S3), consistência dos pilotos, evolução do carro e eficácia estratégica.',
};

const app = express();
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY), model: MODEL });
});

// 1. AI Vehicle Design Assistant (Single concept)
app.post('/api/ai/design', async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || '').trim();
    const teamName = String(req.body?.teamName || 'Equipe').trim();
    if (!prompt) {
      res.status(400).json({ error: 'Descreva o visual desejado para o carro.' });
      return;
    }
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'Você é o Diretor de Design Automotivo de uma equipe de Fórmula 1. Responda sempre em português brasileiro (pt-BR). Converta o pedido do usuário em uma especificação estruturada de pintura para o carro 3D. Retorne apenas cores hexadecimais válidas (#RRGGBB).',
      input: `Equipe: ${teamName}\nPedido de design: ${prompt}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: { type: 'text', mime_type: 'application/json', schema: DESIGN_ITEM_SCHEMA },
    });
    res.json({ design: safeParseJson(interaction.output_text) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao consultar o assistente de design.';
    res.status(502).json({ error: msg });
  }
});

// 1b. AI Vehicle Design Assistant — 3 Distinct Editable Concepts
app.post('/api/ai/design/concepts', async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || '').trim();
    const teamName = String(req.body?.teamName || 'Equipe').trim();
    if (!prompt) {
      res.status(400).json({ error: 'Descreva o estilo desejado para gerar propostas.' });
      return;
    }
    if (!checkRateLimit('design_concepts', 1200)) {
      res.status(429).json({ error: 'Aguarde um instante antes de solicitar novas propostas.' });
      return;
    }
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'Você é o Diretor de Design Automotivo de Fórmula 1. Gere EXATAMENTE 3 conceitos visuais distintos e criativos baseados no pedido do usuário (ex.: uma proposta agressiva, uma elegante/clássica e uma futurista). Responda em pt-BR com cores hexadecimais válidas (#RRGGBB).',
      input: `Equipe: ${teamName}\nPedido: ${prompt}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            concepts: { type: 'array', items: DESIGN_ITEM_SCHEMA },
          },
          required: ['concepts'],
        },
      },
    });
    const parsed = safeParseJson<{ concepts: unknown[] }>(interaction.output_text);
    res.json({ concepts: (parsed.concepts || []).slice(0, 3) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao gerar propostas de pintura.';
    res.status(502).json({ error: msg });
  }
});

// 2. Specialist AI Advisor (Intelligence Center — 5 Roles)
app.post('/api/ai/advisor', async (req, res) => {
  try {
    const { role, question, context } = req.body || {};
    const roleKey = typeof role === 'string' && SPECIALIST_INSTRUCTIONS[role] ? role : 'chefe_equipe';
    if (!context) {
      res.status(400).json({ error: 'Contexto da carreira ausente.' });
      return;
    }
    if (!checkRateLimit(`advisor_${roleKey}`, 900)) {
      res.status(429).json({ error: 'Especialista analisando a solicitação anterior. Tente novamente em 1 segundo.' });
      return;
    }
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `${SPECIALIST_INSTRUCTIONS[roleKey]}
REGRAS RÍGIDAS:
- Responda exclusivamente em português brasileiro (pt-BR), direto e profissional.
- USE APENAS os números e fatos fornecidos em CONTEXTO REAL DA CARREIRA.
- NUNCA invente pilotos, contratos, valores ou resultados que não estejam no contexto.
- Retorne recomendações priorizadas (critico, importante, oportunidade, informativo).`,
      input: `CONTEXTO REAL DA CARREIRA:\n${JSON.stringify(context, null, 2)}\n\nPergunta ou solicitação do Chefe de Equipe: ${question || 'Gere um diagnóstico executivo priorizado do estado atual da equipe.'}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  priority: { type: 'string', enum: ['critico', 'importante', 'oportunidade', 'informativo'] },
                  title: { type: 'string' },
                  summary: { type: 'string' },
                  reasoning: { type: 'string' },
                  suggestedAction: { type: 'string' },
                  targetSection: {
                    type: 'string',
                    enum: ['headquarters', 'team', 'drivers', 'studio_3d', 'development', 'finance', 'calendar', 'race', 'media', 'standings', 'circuits'],
                  },
                },
                required: ['priority', 'title', 'summary', 'reasoning', 'suggestedAction', 'targetSection'],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });
    const parsed = safeParseJson<{ recommendations: unknown[] }>(interaction.output_text);
    res.json({ role: roleKey, recommendations: (parsed.recommendations || []).slice(0, 4) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao consultar especialista de IA.';
    res.status(502).json({ error: msg });
  }
});

// 3. Live Race Strategic Recommendation & Explanation
app.post('/api/ai/race-advice', async (req, res) => {
  try {
    const { trigger, question, context } = req.body || {};
    if (!context) {
      res.status(400).json({ error: 'Contexto de corrida ausente.' });
      return;
    }
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `Você é o Engenheiro de Estratégia e Corrida no muro dos boxes da Fórmula 1.
REGRAS ABSOLUTAS:
- Responda exclusivamente em português brasileiro (pt-BR).
- USE APENAS os números fornecidos em TELEMETRIA REAL (posição, volta, pneus, desgaste %, clima, gap, ERS, setor e circuito).
- NUNCA invente chuva, safety car, batidas, tempos ou nomes de curvas que não estejam nos dados.
- Explique claramente o porquê da recomendação em até 2 frases objetivas.`,
      input: `TELEMETRIA REAL DA CORRIDA:\n${JSON.stringify(context, null, 2)}\n\nGatilho detectado: ${trigger || 'Análise de rotina'}\nPergunta extra: ${question || 'Qual a melhor decisão agora?'}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            priority: { type: 'string', enum: ['critico', 'importante', 'oportunidade', 'informativo'] },
            headline: { type: 'string' },
            message: { type: 'string' },
            reasoning: { type: 'string' },
            actionType: {
              type: 'string',
              enum: [
                'none',
                'pit_soft',
                'pit_medium',
                'pit_hard',
                'pit_inter',
                'pit_wet',
                'pace_conserve',
                'pace_balanced',
                'pace_attack',
                'ers_harvest',
                'ers_deploy',
              ],
            },
            actionLabel: { type: 'string' },
            confidence: { type: 'integer' },
          },
          required: ['priority', 'headline', 'message', 'reasoning', 'actionType', 'actionLabel', 'confidence'],
        },
      },
    });
    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json({
      ...parsed,
      confidence: clamp(Number(parsed.confidence) || 75, 45, 98),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao gerar recomendação estratégica.';
    res.status(502).json({ error: msg });
  }
});

// 4. Apex AI Radio — Strictly grounded in real simulation context & driver personality
app.post('/api/ai/radio', async (req, res) => {
  try {
    const { message, channel, context } = req.body || {};
    if (!message || !context) {
      res.status(400).json({ error: 'Mensagem ou contexto de corrida ausente.' });
      return;
    }

    const ai = getGeminiClient();
    const channelRole =
      channel === 'strategy'
        ? 'Estrategista-Chefe no muro dos boxes'
        : channel === 'technical'
          ? 'Engenheiro Técnico de Telemetria'
          : channel === 'driver'
            ? `Piloto ${context.driver || context.driverName || ''} (personalidade: ${context.personality || 'equilibrada'})`
            : 'Engenheiro de Corrida';

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `Você é o ${channelRole} no rádio oficial de uma equipe de Fórmula 1 durante uma corrida.
REGRAS OBRIGATÓRIAS:
- Responda exclusivamente em português brasileiro (pt-BR), de forma concisa, direta e autêntica (1 a 2 frases curtas).
- Se for um piloto real, lembre-se que é um diálogo ficcional de simulação.
- USE APENAS os fatos numéricos fornecidos em "CONTEXTO REAL DA SIMULAÇÃO".
- NUNCA invente problemas mecânicos, chuva, safety car, posições ou tempos que não estejam no contexto.`,
      input: `CONTEXTO REAL DA SIMULAÇÃO:\n${JSON.stringify(context, null, 2)}\n\nMensagem do Chefe de Equipe: "${String(message)}"`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            tone: { type: 'string', enum: ['info', 'warn', 'critical', 'positive'] },
            recommendedAction: {
              type: 'string',
              enum: ['none', 'pit_soft', 'pit_medium', 'pit_hard', 'pit_inter', 'pit_wet', 'pace_conserve', 'pace_attack', 'ers_harvest', 'ers_deploy'],
            },
          },
          required: ['reply', 'tone', 'recommendedAction'],
        },
      },
    });
    res.json(safeParseJson(interaction.output_text));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro na comunicação de rádio.';
    res.status(502).json({ error: msg });
  }
});

// 5. Media Center & AI Interviews (Fictional Simulation)
app.post('/api/ai/interview', async (req, res) => {
  try {
    const { action, context, question, answer } = req.body || {};
    const ai = getGeminiClient();

    if (action === 'generate_question') {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'Você é um jornalista de automobilismo em uma coletiva de imprensa fictícia no jogo APEX Motorsport. Responda em português brasileiro (pt-BR) natural. Baseie a pergunta estritamente no contexto real da carreira e da última corrida. Não apresente nada como declaração real de pessoas vivas.',
        input: `Contexto atual da carreira:\n${JSON.stringify(context, null, 2)}\n\nCrie uma pergunta incisiva, realista e envolvente para o Chefe de Equipe.`,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              outlet: { type: 'string' },
              reporter: { type: 'string' },
              question: { type: 'string' },
              topic: { type: 'string' },
            },
            required: ['outlet', 'reporter', 'question', 'topic'],
          },
        },
      });
      res.json(safeParseJson(interaction.output_text));
      return;
    }

    if (action === 'evaluate_answer') {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'Você avalia a resposta do Chefe de Equipe em uma coletiva de imprensa fictícia de automobilismo (pt-BR). Avalie com coerência narrativa e gere impactos moderados e uma manchete realista para o portal de notícias interno.',
        input: `Contexto: ${JSON.stringify(context)}\nPergunta: "${String(question)}"\nResposta do Chefe de Equipe: "${String(answer)}"`,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reaction: { type: 'string' },
              headline: { type: 'string' },
              articleBody: { type: 'string' },
              reputationDelta: { type: 'integer' },
              moraleDelta: { type: 'integer' },
              boardDelta: { type: 'integer' },
              fanbaseDelta: { type: 'integer' },
            },
            required: ['reaction', 'headline', 'articleBody', 'reputationDelta', 'moraleDelta', 'boardDelta', 'fanbaseDelta'],
          },
        },
      });
      const parsed = safeParseJson<{
        reaction: string;
        headline: string;
        articleBody: string;
        reputationDelta: number;
        moraleDelta: number;
        boardDelta: number;
        fanbaseDelta: number;
      }>(interaction.output_text);

      res.json({
        reaction: parsed.reaction,
        headline: parsed.headline,
        articleBody: parsed.articleBody,
        reputationDelta: clamp(parsed.reputationDelta, -6, 6),
        moraleDelta: clamp(parsed.moraleDelta, -8, 8),
        boardDelta: clamp(parsed.boardDelta, -8, 8),
        fanbaseDelta: clamp(parsed.fanbaseDelta, -6, 8),
      });
      return;
    }

    res.status(400).json({ error: 'Ação de entrevista inválida.' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro na coletiva de imprensa.';
    res.status(502).json({ error: msg });
  }
});

// 6. Contextual Team Meetings (Driver / Engineer / Sponsor / Board)
app.post('/api/ai/meeting', async (req, res) => {
  try {
    const { action, meetingType, context, choiceLabel, openingQuestion } = req.body || {};
    const ai = getGeminiClient();

    if (action === 'start') {
      const typeMap: Record<string, string> = {
        piloto: 'reunião privada com o piloto principal',
        engenheiro: 'briefing técnico com o Engenheiro-Chefe',
        patrocinador: 'reunião comercial com um patrocinador',
        diretoria: 'reunião de avaliação com a Diretoria',
      };
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'Você conduz uma reunião ficcional de equipe de Fórmula 1 em português brasileiro (pt-BR). Use apenas o contexto real fornecido. Gere abertura realista, questão central e 3 opções distintas de postura para o Chefe de Equipe.',
        input: `Tipo: ${typeMap[meetingType] || 'reunião de equipe'}\nContexto:\n${JSON.stringify(context, null, 2)}`,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              participant: { type: 'string' },
              roleTitle: { type: 'string' },
              opening: { type: 'string' },
              question: { type: 'string' },
              options: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    label: { type: 'string' },
                    hint: { type: 'string' },
                  },
                  required: ['id', 'label', 'hint'],
                },
              },
            },
            required: ['participant', 'roleTitle', 'opening', 'question', 'options'],
          },
        },
      });
      res.json(safeParseJson(interaction.output_text));
      return;
    }

    if (action === 'resolve') {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'Avalie a decisão tomada na reunião ficcional de Fórmula 1 (pt-BR) e retorne uma reação coerente, manchete e impactos numéricos moderados.',
        input: `Tipo: ${meetingType}\nQuestão: ${openingQuestion}\nDecisão do Chefe: ${choiceLabel}\nContexto: ${JSON.stringify(context)}`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              response: { type: 'string' },
              headline: { type: 'string' },
              moraleDelta: { type: 'integer' },
              boardDelta: { type: 'integer' },
              reputationDelta: { type: 'integer' },
              fanbaseDelta: { type: 'integer' },
            },
            required: ['response', 'headline', 'moraleDelta', 'boardDelta', 'reputationDelta', 'fanbaseDelta'],
          },
        },
      });
      const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
      res.json({
        response: parsed.response,
        headline: parsed.headline,
        moraleDelta: clamp(Number(parsed.moraleDelta) || 0, -6, 6),
        boardDelta: clamp(Number(parsed.boardDelta) || 0, -6, 6),
        reputationDelta: clamp(Number(parsed.reputationDelta) || 0, -5, 5),
        fanbaseDelta: clamp(Number(parsed.fanbaseDelta) || 0, -5, 5),
      });
      return;
    }

    res.status(400).json({ error: 'Ação de reunião inválida.' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao conduzir reunião com IA.';
    res.status(502).json({ error: msg });
  }
});

// 7. Negotiation Dialogue (strictly wraps deterministic outcome)
app.post('/api/ai/negotiate', async (req, res) => {
  try {
    const { driverName, teamName, outcome, offerSalary, minSalary, years, role, playerNote } = req.body || {};
    const ai = getGeminiClient();

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'Você redige a resposta de um empresário/piloto em uma negociação contratual fictícia de automobilismo, exclusivamente em português brasileiro (pt-BR). O resultado já foi decidido pelo motor determinístico: respeite-o estritamente.',
      input: `Piloto: ${driverName}\nEquipe: ${teamName}\nResultado determinístico: ${outcome}\nSalário ofertado: ${offerSalary}\nSalário mínimo esperado: ${minSalary}\nDuração: ${years} ano(s)\nPapel prometido: ${role}\nObservação do Chefe: ${playerNote || 'Nenhuma'}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: { dialogue: { type: 'string' } },
          required: ['dialogue'],
        },
      },
    });
    res.json(safeParseJson(interaction.output_text));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao gerar diálogo de negociação.';
    res.status(502).json({ error: msg });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' || fs.existsSync(path.resolve(__dirname, 'dist/index.html'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Apex Motorsport server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
