import { apiFetch } from './client';
import type { CoachingLog, Feedback } from '../types';

export function getCoachingLogs(): Promise<CoachingLog[]> {
  return apiFetch<CoachingLog[]>('/workflows/coaching-logs');
}

export function acknowledgeCoachingLog(id: string): Promise<CoachingLog> {
  return apiFetch<CoachingLog>(`/workflows/coaching-logs/${id}/acknowledge`, { method: 'POST' });
}

export function getServiceRecovery(): Promise<Feedback[]> {
  return apiFetch<Feedback[]>('/workflows/service-recovery');
}

export function initiateServiceRecovery(feedbackId: string, notes: string) {
  return apiFetch(`/workflows/service-recovery/${feedbackId}`, {
    method: 'POST',
    body: JSON.stringify({ notes }),
  });
}

export function retriage(feedbackId: string) {
  return apiFetch('/workflows/triage', { method: 'POST', body: JSON.stringify({ feedbackId }) });
}
