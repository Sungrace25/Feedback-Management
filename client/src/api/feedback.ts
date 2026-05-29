import { apiFetch } from './client';
import type { Feedback } from '../types';

export interface FeedbackFilters {
  status?: string;
  severity?: string;
  channel?: string;
  touchpoint?: string;
  dateFrom?: string;
  dateTo?: string;
}

export function listFeedback(filters?: FeedbackFilters): Promise<Feedback[]> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
  }
  const qs = params.toString();
  return apiFetch<Feedback[]>(`/feedback${qs ? `?${qs}` : ''}`);
}

export function getFeedback(id: string): Promise<Feedback> {
  return apiFetch<Feedback>(`/feedback/${id}`);
}

export function getFeedbackTimeline(id: string) {
  return apiFetch(`/feedback/${id}/timeline`);
}

export function createFeedback(data: Partial<Feedback>): Promise<Feedback> {
  return apiFetch<Feedback>('/feedback', { method: 'POST', body: JSON.stringify(data) });
}

export function updateFeedbackStatus(id: string, status: string, notes?: string, performedBy?: string): Promise<Feedback> {
  return apiFetch<Feedback>(`/feedback/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, notes, performedBy }),
  });
}

export function assignFeedback(id: string, dept: string, assignedTo?: string, notes?: string): Promise<Feedback> {
  return apiFetch<Feedback>(`/feedback/${id}/assign`, {
    method: 'PATCH',
    body: JSON.stringify({ dept, assignedTo, notes }),
  });
}

export function escalateFeedback(id: string, notes: string, performedBy?: string): Promise<Feedback> {
  return apiFetch<Feedback>(`/feedback/${id}/escalate`, {
    method: 'POST',
    body: JSON.stringify({ notes, performedBy }),
  });
}

export function resolveFeedback(id: string, notes: string, performedBy?: string): Promise<Feedback> {
  return apiFetch<Feedback>(`/feedback/${id}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ notes, performedBy }),
  });
}
