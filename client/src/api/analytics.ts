import { apiFetch } from './client';
import type { AnomalyAlert, NPSTrend, SentimentTrend, CohortData } from '../types';

export function getNPS(clinicId?: string) {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch<{ overall: number; count: number; touchpointBreakdown: Array<{ touchpoint: string; nps: number; count: number }> }>(`/analytics/nps${qs}`);
}

export function getSentiment(clinicId?: string) {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch<Record<string, number>>(`/analytics/sentiment${qs}`);
}

export function getTrends(days = 30, clinicId?: string) {
  const params = new URLSearchParams({ days: String(days) });
  if (clinicId) params.set('clinicId', clinicId);
  return apiFetch<{ nps: NPSTrend[]; sentiment: SentimentTrend[] }>(`/analytics/trends?${params}`);
}

export function getAnomalies(clinicId?: string) {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch<AnomalyAlert[]>(`/analytics/anomalies${qs}`);
}

export function getCohorts(clinicId?: string) {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch<CohortData[]>(`/analytics/cohorts${qs}`);
}

export function getCategories(clinicId?: string) {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch<Array<{ category: string; count: number; avgSentiment: number | null }>>(`/analytics/categories${qs}`);
}

export function getSLA(clinicId?: string) {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch<{ total: number; breached: number; compliant: number; complianceRate: number; bySeverity: unknown[] }>(`/analytics/sla${qs}`);
}
