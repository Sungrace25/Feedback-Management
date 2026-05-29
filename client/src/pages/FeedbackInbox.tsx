import React, { useEffect, useState } from 'react';
import { listFeedback } from '../api/feedback';
import type { Feedback } from '../types';
import FeedbackCard from '../components/feedback/FeedbackCard';

const STATUSES = ['', 'NEW', 'ACKNOWLEDGED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'];
const SEVERITIES = ['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const CHANNELS = ['', 'KIOSK', 'TABLET', 'SMS', 'EMAIL', 'QR_CODE', 'WEB_PORTAL', 'PHONE', 'SOCIAL_MEDIA', 'MANUAL'];
const TOUCHPOINTS = ['', 'PRE_CONSULTATION', 'POST_CONSULTATION', 'POST_PROCEDURE_24H', 'POST_PROCEDURE_7D', 'POST_PROCEDURE_30D', 'LOYALTY', 'COMPLAINT_ESCALATION'];

export default function FeedbackInbox() {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: '', severity: '', channel: '', touchpoint: '', dateFrom: '', dateTo: '',
  });

  const fetchFeedbacks = () => {
    setLoading(true);
    listFeedback(Object.fromEntries(Object.entries(filters).filter(([, v]) => v)))
      .then(setFeedbacks)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchFeedbacks(); }, []);

  const statusCounts = STATUSES.slice(1).reduce<Record<string, number>>((acc, s) => {
    acc[s] = feedbacks.filter(f => f.status === s).length;
    return acc;
  }, {});

  return (
    <div>
      <div className="page-header flex-between">
        <div>
          <h1>Feedback Inbox</h1>
          <p>{feedbacks.length} records</p>
        </div>
      </div>

      {/* Summary counts */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {Object.entries(statusCounts).map(([status, count]) => (
          <div key={status} style={{
            padding: '4px 12px',
            borderRadius: 20,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            fontSize: 12,
            cursor: 'pointer',
          }} onClick={() => {
            setFilters(f => ({ ...f, status: f.status === status ? '' : status }));
          }}>
            <span className={`badge badge-${status.toLowerCase()}`} style={{ marginRight: 4, fontSize: 10 }}>{status}</span>
            {count}
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div className="card mb-16" style={{ padding: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 8 }}>
          <select className="select" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
            {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
          </select>
          <select className="select" value={filters.severity} onChange={e => setFilters(f => ({ ...f, severity: e.target.value }))}>
            {SEVERITIES.map(s => <option key={s} value={s}>{s || 'All Severities'}</option>)}
          </select>
          <select className="select" value={filters.channel} onChange={e => setFilters(f => ({ ...f, channel: e.target.value }))}>
            {CHANNELS.map(s => <option key={s} value={s}>{s || 'All Channels'}</option>)}
          </select>
          <select className="select" value={filters.touchpoint} onChange={e => setFilters(f => ({ ...f, touchpoint: e.target.value }))}>
            {TOUCHPOINTS.map(s => <option key={s} value={s}>{s ? s.replace(/_/g, ' ') : 'All Touchpoints'}</option>)}
          </select>
          <input type="date" className="input" value={filters.dateFrom} onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))} style={{ fontSize: 13 }} />
          <input type="date" className="input" value={filters.dateTo} onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))} style={{ fontSize: 13 }} />
          <button className="btn btn-primary" onClick={fetchFeedbacks}>Apply Filters</button>
          <button className="btn" onClick={() => { setFilters({ status: '', severity: '', channel: '', touchpoint: '', dateFrom: '', dateTo: '' }); setTimeout(fetchFeedbacks, 0); }}>Reset</button>
        </div>
      </div>

      {error && <div className="error-state mb-16">{error}</div>}
      {loading ? (
        <div className="loading">Loading feedback...</div>
      ) : feedbacks.length === 0 ? (
        <div className="empty-state">No feedback found with current filters.</div>
      ) : (
        <div>
          {feedbacks.map(f => <FeedbackCard key={f.id} feedback={f} />)}
        </div>
      )}
    </div>
  );
}
