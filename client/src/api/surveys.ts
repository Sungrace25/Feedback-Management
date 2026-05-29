import { apiFetch } from './client';
import type { SurveyTemplate, SurveyResponse } from '../types';

export function getTemplates(filters?: { touchpoint?: string; channel?: string }): Promise<SurveyTemplate[]> {
  const params = new URLSearchParams();
  if (filters?.touchpoint) params.set('touchpoint', filters.touchpoint);
  if (filters?.channel) params.set('channel', filters.channel);
  const qs = params.toString();
  return apiFetch<SurveyTemplate[]>(`/surveys/templates${qs ? `?${qs}` : ''}`);
}

export function getTemplate(id: string): Promise<SurveyTemplate> {
  return apiFetch<SurveyTemplate>(`/surveys/templates/${id}`);
}

export function createTemplate(data: Partial<SurveyTemplate>): Promise<SurveyTemplate> {
  return apiFetch<SurveyTemplate>('/surveys/templates', { method: 'POST', body: JSON.stringify(data) });
}

export function submitSurveyResponse(data: {
  templateId: string;
  patientId?: string;
  answers: Record<string, unknown>;
  submittedVia?: string;
}) {
  return apiFetch('/surveys/respond', { method: 'POST', body: JSON.stringify(data) });
}

export function getSurveyByToken(token: string) {
  return apiFetch(`/surveys/respond/${token}`);
}

export function getSurveyResponses(): Promise<SurveyResponse[]> {
  return apiFetch<SurveyResponse[]>('/surveys/responses');
}
