import {
  AILiveryConcept,
  AIMeetingOutcome,
  AIMeetingResponse,
  AIPriority,
  AIRaceRecommendation,
  AISpecialistRole,
} from '../types/ai';
import { NavSection } from '../types/game';

export type AIDesignResponse = AILiveryConcept;

export interface AIRadioResponse {
  reply: string;
  tone: 'info' | 'warn' | 'critical' | 'positive';
  recommendedAction:
    | 'none'
    | 'pit_soft'
    | 'pit_medium'
    | 'pit_hard'
    | 'pit_inter'
    | 'pit_wet'
    | 'pace_conserve'
    | 'pace_attack'
    | 'ers_harvest'
    | 'ers_deploy';
}

export interface AIInterviewQuestion {
  outlet: string;
  reporter: string;
  question: string;
  topic: string;
}

export interface AIInterviewEvaluation {
  reaction: string;
  headline: string;
  articleBody: string;
  reputationDelta: number;
  moraleDelta: number;
  boardDelta: number;
  fanbaseDelta: number;
}

export interface AIAdvisorItem {
  priority: AIPriority;
  title: string;
  summary: string;
  reasoning: string;
  suggestedAction: string;
  targetSection: NavSection;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: 'Resposta inválida do servidor.' }));
  if (!res.ok) {
    throw new Error(data?.error || 'Falha ao comunicar com o serviço de IA.');
  }
  return data as T;
}

export const aiClient = {
  async health(): Promise<{ ok: boolean; aiConfigured: boolean; model?: string }> {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, aiConfigured: false };
    return res.json();
  },

  async designLivery(prompt: string, teamName: string): Promise<AIDesignResponse> {
    const res = await postJson<{ design: AIDesignResponse }>('/api/ai/design', { prompt, teamName });
    return res.design;
  },

  async designLiveryConcepts(prompt: string, teamName: string): Promise<AILiveryConcept[]> {
    const res = await postJson<{ concepts: AILiveryConcept[] }>('/api/ai/design/concepts', { prompt, teamName });
    return res.concepts;
  },

  async askSpecialist(
    role: AISpecialistRole,
    context: Record<string, unknown>,
    question?: string
  ): Promise<{ role: AISpecialistRole; recommendations: AIAdvisorItem[] }> {
    return postJson('/api/ai/advisor', { role, context, question });
  },

  async raceAdvice(
    trigger: string,
    context: Record<string, unknown>,
    question?: string
  ): Promise<Omit<AIRaceRecommendation, 'id' | 'driverId' | 'driverCode' | 'lap' | 'source'>> {
    return postJson('/api/ai/race-advice', { trigger, context, question });
  },

  async sendRadio(
    message: string,
    channel: 'driver' | 'engineer' | 'strategy' | 'technical',
    context: Record<string, unknown>
  ): Promise<AIRadioResponse> {
    return postJson<AIRadioResponse>('/api/ai/radio', { message, channel, context });
  },

  async generateInterviewQuestion(context: Record<string, unknown>): Promise<AIInterviewQuestion> {
    return postJson<AIInterviewQuestion>('/api/ai/interview', {
      action: 'generate_question',
      context,
    });
  },

  async evaluateInterviewAnswer(
    context: Record<string, unknown>,
    question: string,
    answer: string
  ): Promise<AIInterviewEvaluation> {
    return postJson<AIInterviewEvaluation>('/api/ai/interview', {
      action: 'evaluate_answer',
      context,
      question,
      answer,
    });
  },

  async startMeeting(
    meetingType: 'piloto' | 'engenheiro' | 'patrocinador' | 'diretoria',
    context: Record<string, unknown>
  ): Promise<AIMeetingResponse> {
    return postJson<AIMeetingResponse>('/api/ai/meeting', {
      action: 'start',
      meetingType,
      context,
    });
  },

  async resolveMeeting(
    meetingType: 'piloto' | 'engenheiro' | 'patrocinador' | 'diretoria',
    context: Record<string, unknown>,
    openingQuestion: string,
    choiceLabel: string
  ): Promise<AIMeetingOutcome> {
    return postJson<AIMeetingOutcome>('/api/ai/meeting', {
      action: 'resolve',
      meetingType,
      context,
      openingQuestion,
      choiceLabel,
    });
  },

  async negotiationDialogue(payload: {
    driverName: string;
    teamName: string;
    outcome: 'ACEITO' | 'CONTRAPROPOSTA' | 'RECUSADO';
    offerSalary: string;
    minSalary: string;
    years: number;
    role: string;
    playerNote?: string;
  }): Promise<string> {
    const res = await postJson<{ dialogue: string }>('/api/ai/negotiate', payload);
    return res.dialogue;
  },
};
