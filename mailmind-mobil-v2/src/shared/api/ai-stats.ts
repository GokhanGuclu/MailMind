import { apiRequest } from './client';

export type AiStats = {
  windowDays: number;
  totalAnalyses: number;
  proposalsCreated: number;
  done: number;
  failed: number;
  failureRate: number;
  latency: { p50Ms: number; p95Ms: number; samples: number };
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  topModel?: { name: string; count: number };
  daily?: number[];
};

export const aiStatsApi = {
  summary(days?: number) {
    const qs = days ? `?days=${days}` : '';
    return apiRequest<AiStats>(`/ai/stats${qs}`, { method: 'GET' });
  },
};
