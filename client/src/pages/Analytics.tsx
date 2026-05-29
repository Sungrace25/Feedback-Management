import React, { useEffect, useState } from 'react';
import { getNPS, getSentiment, getTrends, getCohorts, getCategories } from '../api/analytics';
import type { CohortData, NPSTrend } from '../types';
import TrendLineChart from '../components/charts/TrendLineChart';
import CohortHeatmap from '../components/charts/CohortHeatmap';
import BarComparison from '../components/charts/BarComparison';
import SentimentChart from '../components/dashboard/SentimentChart';

export default function Analytics() {
  const [npsData, setNpsData] = useState<{ overall: number; count: number; touchpointBreakdown: Array<{ touchpoint: string; nps: number; count: number }> } | null>(null);
  const [sentiment, setSentiment] = useState<Record<string, number>>({});
  const [trends, setTrends] = useState<{ nps: NPSTrend[] }>({ nps: [] });
  const [cohorts, setCohorts] = useState<CohortData[]>([]);
  const [categories, setCategories] = useState<Array<{ category: string; count: number; avgSentiment: number | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getNPS(), getSentiment(), getTrends(30), getCohorts(), getCategories()])
      .then(([nps, sent, trend, cohs, cats]) => {
        setNpsData(nps);
        setSentiment(sent);
        setTrends(trend);
        setCohorts(cohs);
        setCategories(cats);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading analytics...</div>;
  if (error) return <div className="error-state">{error}</div>;

  const catChartData = categories.sort((a, b) => b.count - a.count).slice(0, 10).map(c => ({
    name: c.category.replace(/_/g, ' '),
    count: c.count,
    sentiment: c.avgSentiment != null ? Math.round(c.avgSentiment * 100) : 0,
  }));

  const touchpointData = (npsData?.touchpointBreakdown || []).map(t => ({
    name: t.touchpoint.replace(/_/g, ' ').replace('POST PROCEDURE', 'POST-PROC'),
    nps: t.nps,
    count: t.count,
  }));

  return (
    <div>
      <div className="page-header">
        <h1>Analytics</h1>
        <p>Trends, sentiment, and performance insights</p>
      </div>

      {/* NPS Summary */}
      <div className="card mb-16">
        <div className="flex-between mb-16">
          <div>
            <div style={{ fontWeight: 600 }}>Overall NPS</div>
            <div style={{ fontSize: 40, fontWeight: 700, color: npsData && npsData.overall >= 30 ? 'var(--success)' : npsData && npsData.overall >= 0 ? 'var(--warning)' : 'var(--danger)' }}>
              {npsData && npsData.overall > 0 ? '+' : ''}{npsData?.overall ?? '—'}
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>from {npsData?.count || 0} responses</div>
          </div>
        </div>
        {trends.nps.length > 0 && (
          <TrendLineChart
            data={trends.nps as unknown as Record<string, unknown>[]}
            series={[{ key: 'nps', label: 'NPS', color: '#2563EB' }]}
            xKey="date"
            height={200}
          />
        )}
      </div>

      {/* NPS by Touchpoint */}
      {touchpointData.length > 0 && (
        <div className="card mb-16">
          <div style={{ fontWeight: 600, marginBottom: 16 }}>NPS by Touchpoint</div>
          <BarComparison
            data={touchpointData}
            bars={[{ key: 'nps', label: 'NPS Score', color: '#2563EB' }]}
            height={220}
          />
        </div>
      )}

      <div className="grid-2 mb-16">
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16 }}>Sentiment Distribution</div>
          <SentimentChart data={sentiment} />
        </div>
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16 }}>Category Volume & Sentiment</div>
          <BarComparison
            data={catChartData}
            bars={[
              { key: 'count', label: 'Volume', color: '#2563EB' },
              { key: 'sentiment', label: 'Avg Sentiment %', color: '#7C3AED' },
            ]}
            height={220}
          />
        </div>
      </div>

      {/* Cohort Heatmap */}
      <div className="card">
        <div style={{ fontWeight: 600, marginBottom: 16 }}>NPS by Procedure Category & Month</div>
        <CohortHeatmap data={cohorts} />
      </div>
    </div>
  );
}
