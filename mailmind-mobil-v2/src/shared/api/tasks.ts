import { apiRequest } from './client';

export type TaskStatus = 'PENDING' | 'DONE' | string;

export type Task = {
  id: string;
  title: string;
  notes?: string | null;
  due?: string | null;
  status: TaskStatus;
  source?: 'AI' | 'MANUAL' | string;
  createdAt?: string;
  updatedAt?: string;
};

export const tasksApi = {
  list() {
    return apiRequest<Task[]>('/tasks', { method: 'GET' });
  },
  create(payload: { title: string; notes?: string; due?: string }) {
    return apiRequest<Task>('/tasks', { method: 'POST', body: payload });
  },
  update(id: string, patch: Partial<Task>) {
    return apiRequest<Task>(`/tasks/${id}`, { method: 'PATCH', body: patch });
  },
  remove(id: string) {
    return apiRequest<{ ok: true }>(`/tasks/${id}`, { method: 'DELETE' });
  },
};
