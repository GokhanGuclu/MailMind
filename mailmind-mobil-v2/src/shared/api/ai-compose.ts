import { apiRequest } from './client';

export type AiComposePayload = {
  prompt: string;
  language?: 'tr' | 'en';
  tone?: 'formal' | 'friendly' | 'neutral' | 'concise' | 'persuasive';
  length?: 'short' | 'normal' | 'long';
};

export type AiComposeResult = {
  subject?: string;
  bodyText?: string;
  bodyHtml?: string;
};

export const aiApi = {
  compose(payload: AiComposePayload) {
    return apiRequest<AiComposeResult>('/ai/compose', { method: 'POST', body: payload });
  },
};
