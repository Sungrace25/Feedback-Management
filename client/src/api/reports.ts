import { apiFetch } from './client';
import type { DashboardKPIs, ProviderScore, ReportSnapshot } from '../types';

export function getDashboard(clinicId?: string): Promise<DashboardKPIs> {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch<DashboardKPIs>(`/reports/dashboard${qs}`);
}

export function getWeeklyReport(clinicId?: string): Promise<ReportSnapshot> {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch<ReportSnapshot>(`/reports/weekly${qs}`);
}

export function getMonthlyReport(clinicId?: string): Promise<ReportSnapshot> {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch<ReportSnapshot>(`/reports/monthly${qs}`);
}

export function getProviderScorecard(clinicId?: string): Promise<ProviderScore[]> {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch<ProviderScore[]>(`/reports/provider-scorecard${qs}`);
}

export function getBenchmarks(clinicId?: string) {
  const qs = clinicId ? `?clinicId=${clinicId}` : '';
  return apiFetch(`/reports/benchmarks${qs}`);
}

export function generateReports(clinicId?: string) {
  return apiFetch('/reports/generate', { method: 'POST', body: JSON.stringify({ clinicId }) });
}
