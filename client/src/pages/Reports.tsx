import React, { useEffect, useState } from 'react';
import { getWeeklyReport, getMonthlyReport, generateReports } from '../api/reports';
import type { ReportSnapshot } from '../types';

type Period = 'WEEKLY' | 'MONTHLY';

export default function Reports() {
  const [period, setPeriod] = useState<Period>('WEEKLY');
  const [report, setReport] = useState<ReportSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const fetchReport = (p: Period) => {
    setLoading(true);
    setError('');
    const fn = p === 'WEEKLY' ? getWeeklyReport : getMonthlyReport;
    fn()
      .then(setReport)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchReport(period); }, [period]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await generateReports();
      fetchReport(period);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate');
    } finally {
      setGenerating(false);
    }
  };

  const data = report?.data as Record<string, unknown> | undefined;

  return (
    <div>
      <div className="page-header flex-between">
        <div>
          <h1>Reports</h1>
          <p>Period-over-period performance snapshots</p>
        </div>
        <button className="btn btn-primary" onClick={handleGenerate} disabled={generating}>
          {generating ? 'Generating...' : '↻ Generate Reports'}
        </button>
      </div>

      {/* Period tabs */}
      <div style={{ display: 'flex', gap: 2, marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
        {(['WEEKLY', 'MONTHLY'] as Period[]).map(p => (
          <button key={p} onClick={() => setPeriod(p)} style={{
            padding: '8px 20px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: 14,
            color: period === p ? 'var(--primary)' : 'var(--muted)',
            borderBottom: period === p ? '2px solid var(--primary)' : '2px solid transparent',
            transition: 'all 0.15s',
          }}>
            {p.charAt(0) + p.slice(1).toLowerCase()} Report
          </button>
        ))}
      </div>

      {error && <div className="error-state mb-16">{error}</div>}

      {loading ? (
        <div className="loading">Loading report...</div>
      ) : !report || !data ? (
        <div className="empty-state">No {period.toLowerCase()} report found. Click Generate Reports.</div>
      ) : (
        <div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>
            Period: {new Date(report.startDate).toLocaleDateString()} — {new Date(report.endDate).toLocaleDateString()}
            &nbsp;&bull;&nbsp;Generated: {new Date(report.generatedAt).toLocaleString()}
          </div>

          <div className="grid-4 mb-16">
            {[
              { label: 'Total Feedback', value: String(data.totalFeedback ?? '—') },
              { label: 'NPS Score', value: String(data.nps ?? '—') },
              { label: 'SLA Compliance', value: data.slaComplianceRate != null ? `${data.slaComplianceRate}%` : '—' },
              { label: 'SLA Breaches', value: String(data.slaBreachedCount ?? '—') },
            ].map(kpi => (
              <div key={kpi.label} className="card">
                <div style={{ fontSize: 12, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{kpi.label}</div>
                <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>{kpi.value}</div>
              </div>
            ))}
          </div>

          {(() => {
            const sentimentBd = data.sentimentBreakdown as Record<string, number> | undefined;
            const statusCnt = data.statusCount as Record<string, number> | undefined;
            return (
          <div className="grid-2 mb-16">
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 12 }}>Sentiment Breakdown</div>
              {sentimentBd && Object.entries(sentimentBd).map(([label, count]) => (
                <div key={label} className="flex-between mb-8">
                  <span style={{ fontSize: 13 }}>{label.replace(/_/g, ' ')}</span>
                  <span style={{ fontWeight: 600 }}>{count}</span>
                </div>
              ))}
            </div>
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 12 }}>Status Breakdown</div>
              {statusCnt && Object.entries(statusCnt).map(([status, count]) => (
                <div key={status} className="flex-between mb-8">
                  <span className={`badge badge-${status.toLowerCase()}`}>{status.replace(/_/g, ' ')}</span>
                  <span style={{ fontWeight: 600 }}>{count}</span>
                </div>
              ))}
            </div>
          </div>
            );
          })()}

          {(data.categoryCount as Record<string, number> | undefined) && (
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 12 }}>Top Categories</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
                {Object.entries(data.categoryCount as Record<string, number>)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 8)
                  .map(([cat, count]) => (
                    <div key={cat} style={{ padding: '8px 12px', background: 'var(--background)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{cat.replace(/_/g, ' ')}</div>
                      <div style={{ fontSize: 20, fontWeight: 700 }}>{count}</div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
