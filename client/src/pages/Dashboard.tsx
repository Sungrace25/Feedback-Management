import React, { useEffect, useState } from 'react';
import { getDashboard } from '../api/reports';
import { getAnomalies, getTrends } from '../api/analytics';
import type { DashboardKPIs, AnomalyAlert, NPSTrend } from '../types';
import KPICard from '../components/dashboard/KPICard';
import NPSGauge from '../components/dashboard/NPSGauge';
import SentimentChart from '../components/dashboard/SentimentChart';
import AnomalyAlertBanner from '../components/dashboard/AnomalyAlertBanner';
import TrendLineChart from '../components/charts/TrendLineChart';

export default function Dashboard() {
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [alerts, setAlerts] = useState<AnomalyAlert[]>([]);
  const [npsTrend, setNpsTrend] = useState<NPSTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getDashboard(), getAnomalies(), getTrends(30)])
      .then(([kpisData, alertsData, trendsData]) => {
        setKpis(kpisData);
        setAlerts(alertsData);
        setNpsTrend(trendsData.nps);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-state">{error}</div>;
  if (!kpis) return null;

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Real-time feedback overview for Lumina Aesthetic Clinic</p>
      </div>

      {alerts.length > 0 && (
        <div className="mb-24">
          <AnomalyAlertBanner alerts={alerts} />
        </div>
      )}

      <div className="grid-5 mb-24">
        <KPICard
          title="Feedback This Week"
          value={kpis.totalFeedbackThisWeek}
          subtitle="vs last week"
        />
        <KPICard
          title="NPS Score"
          value={kpis.npsScore > 0 ? `+${kpis.npsScore}` : kpis.npsScore}
          subtitle="overall"
          color={kpis.npsScore >= 30 ? 'var(--success)' : kpis.npsScore >= 0 ? 'var(--warning)' : 'var(--danger)'}
        />
        <KPICard
          title="Avg Resolution"
          value={`${kpis.avgResolutionHours}h`}
          subtitle="time to resolve"
        />
        <KPICard
          title="SLA Compliance"
          value={`${kpis.slaComplianceRate}%`}
          subtitle="of tickets"
          color={kpis.slaComplianceRate >= 80 ? 'var(--success)' : 'var(--danger)'}
        />
        <KPICard
          title="Open Critical"
          value={kpis.openCriticalCount}
          subtitle="need immediate action"
          color={kpis.openCriticalCount > 0 ? 'var(--danger)' : 'var(--success)'}
        />
      </div>

      <div className="grid-2 mb-24">
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16 }}>NPS Overview</div>
          <NPSGauge score={kpis.npsScore} />
          <div style={{ textAlign: 'center', marginTop: 12, fontSize: 13, color: 'var(--muted)' }}>
            {kpis.npsScore >= 50 ? 'Excellent' : kpis.npsScore >= 30 ? 'Good' : kpis.npsScore >= 0 ? 'Needs Improvement' : 'Poor'} performance
          </div>
        </div>
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16 }}>Sentiment Distribution (30 days)</div>
          <SentimentChart data={kpis.sentimentBreakdown} />
        </div>
      </div>

      {npsTrend.length > 0 && (
        <div className="card mb-24">
          <div style={{ fontWeight: 600, marginBottom: 16 }}>NPS Trend (Last 30 Days)</div>
          <TrendLineChart
            data={npsTrend as unknown as Record<string, unknown>[]}
            series={[{ key: 'nps', label: 'NPS Score', color: '#2563EB' }]}
            xKey="date"
            height={220}
          />
        </div>
      )}
    </div>
  );
}
