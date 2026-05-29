import React, { useEffect, useState } from 'react';
import { getProviderScorecard } from '../api/reports';
import type { ProviderScore } from '../types';
import BarComparison from '../components/charts/BarComparison';

export default function ProviderScorecard() {
  const [scores, setScores] = useState<ProviderScore[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getProviderScorecard()
      .then(data => {
        setScores(data);
        if (data.length > 0) setSelected(data[0].providerId);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading scorecard...</div>;
  if (error) return <div className="error-state">{error}</div>;

  const selectedProvider = scores.find(s => s.providerId === selected);
  const clinicAvgNPS = scores.length > 0 ? Math.round(scores.reduce((a, s) => a + s.npsAvg, 0) / scores.length) : 0;
  const clinicAvgSentiment = scores.length > 0 ? scores.reduce((a, s) => a + s.sentimentAvg, 0) / scores.length : 0;

  const comparisonData = selectedProvider ? [
    { name: selectedProvider.providerName.split(' ').slice(-1)[0], nps: selectedProvider.npsAvg, sentiment: Math.round(selectedProvider.sentimentAvg * 100) },
    { name: 'Clinic Avg', nps: clinicAvgNPS, sentiment: Math.round(clinicAvgSentiment * 100) },
  ] : [];

  return (
    <div>
      <div className="page-header">
        <h1>Provider Scorecard</h1>
        <p>Individual provider performance metrics</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20 }}>
        {/* Provider list */}
        <div className="card" style={{ padding: 0, alignSelf: 'start' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 13 }}>
            Providers ({scores.length})
          </div>
          {scores.map(s => (
            <div
              key={s.providerId}
              onClick={() => setSelected(s.providerId)}
              style={{
                padding: '12px 16px',
                cursor: 'pointer',
                borderLeft: selected === s.providerId ? '3px solid var(--primary)' : '3px solid transparent',
                background: selected === s.providerId ? '#EFF6FF' : 'transparent',
                borderBottom: '1px solid var(--border)',
                transition: 'all 0.1s',
              }}
            >
              <div style={{ fontWeight: 600, fontSize: 14 }}>{s.providerName}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.role} · {s.department}</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>NPS: <strong>{s.npsAvg > 0 ? '+' : ''}{s.npsAvg}</strong> · {s.feedbackCount} reviews</div>
            </div>
          ))}
        </div>

        {/* Detail */}
        <div>
          {selectedProvider ? (
            <>
              <div className="card mb-16">
                <div style={{ fontSize: 18, fontWeight: 700 }}>{selectedProvider.providerName}</div>
                <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
                  {selectedProvider.role} · {selectedProvider.department}
                </div>

                <div className="grid-4 mt-16">
                  {[
                    { label: 'NPS Average', value: `${selectedProvider.npsAvg > 0 ? '+' : ''}${selectedProvider.npsAvg}`, color: selectedProvider.npsAvg >= 30 ? 'var(--success)' : selectedProvider.npsAvg >= 0 ? 'var(--warning)' : 'var(--danger)' },
                    { label: 'Feedback Count', value: String(selectedProvider.feedbackCount), color: 'var(--text)' },
                    { label: 'SLA Breaches', value: String(selectedProvider.slaBreachCount), color: selectedProvider.slaBreachCount > 0 ? 'var(--danger)' : 'var(--success)' },
                    { label: 'Coaching Logs', value: String(selectedProvider.coachingCount), color: selectedProvider.coachingCount > 0 ? 'var(--warning)' : 'var(--success)' },
                  ].map(kpi => (
                    <div key={kpi.label} style={{ textAlign: 'center', padding: '12px 8px', background: 'var(--background)', borderRadius: 8 }}>
                      <div style={{ fontSize: 28, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>{kpi.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {comparisonData.length > 0 && (
                <div className="card">
                  <div style={{ fontWeight: 600, marginBottom: 16 }}>vs Clinic Average</div>
                  <BarComparison
                    data={comparisonData}
                    bars={[
                      { key: 'nps', label: 'NPS Score', color: '#2563EB' },
                      { key: 'sentiment', label: 'Sentiment %', color: '#7C3AED' },
                    ]}
                    height={220}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">Select a provider to view their scorecard.</div>
          )}
        </div>
      </div>
    </div>
  );
}
