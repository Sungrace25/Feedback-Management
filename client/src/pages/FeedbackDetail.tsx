import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getFeedback } from '../api/feedback';
import type { Feedback } from '../types';
import SeverityBadge from '../components/feedback/SeverityBadge';
import SLATimer from '../components/feedback/SLATimer';
import CategoryTag from '../components/feedback/CategoryTag';
import ResolutionPanel from '../components/feedback/ResolutionPanel';

export default function FeedbackDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    getFeedback(id)
      .then(setFeedback)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="loading">Loading feedback...</div>;
  if (error) return <div className="error-state">{error}</div>;
  if (!feedback) return null;

  let categories: string[] = [];
  try { categories = JSON.parse(feedback.categories); } catch { categories = []; }

  const sentimentPct = feedback.sentimentScore != null
    ? Math.round(((feedback.sentimentScore + 1) / 2) * 100)
    : 50;
  const sentimentColor = feedback.sentimentScore == null ? '#94A3B8' :
    feedback.sentimentScore > 0.1 ? '#059669' :
    feedback.sentimentScore < -0.1 ? '#DC2626' : '#D97706';

  return (
    <div>
      <button className="btn btn-sm mb-16" onClick={() => navigate(-1)}>← Back</button>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
        {/* Main content */}
        <div>
          {/* Header card */}
          <div className="card mb-16">
            <div className="flex-between mb-16">
              <div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>
                  {feedback.patient?.externalRef || feedback.patient?.email || 'Anonymous Patient'}
                </div>
                <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
                  {feedback.touchpoint.replace(/_/g, ' ')} &bull; {feedback.channel} &bull; {feedback.procedureType?.name || 'N/A'} &bull;{' '}
                  Received: {new Date(feedback.receivedAt).toLocaleString()}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                {feedback.npsScore != null && (
                  <div style={{
                    fontSize: 40,
                    fontWeight: 700,
                    color: feedback.npsScore >= 9 ? 'var(--success)' : feedback.npsScore >= 7 ? 'var(--warning)' : 'var(--danger)',
                    lineHeight: 1,
                  }}>
                    {feedback.npsScore}
                  </div>
                )}
                {feedback.npsScore != null && <div style={{ fontSize: 11, color: 'var(--muted)' }}>NPS SCORE</div>}
              </div>
            </div>

            <div className="flex-center gap-8 mb-12" style={{ flexWrap: 'wrap' }}>
              <SeverityBadge severity={feedback.severity} />
              <span className={`badge badge-${feedback.status.toLowerCase()}`}>{feedback.status.replace(/_/g, ' ')}</span>
              {categories.map(cat => <CategoryTag key={cat} category={cat} />)}
            </div>

            {feedback.rawText && (
              <div style={{
                background: 'var(--background)',
                borderRadius: 8,
                padding: 16,
                fontSize: 14,
                lineHeight: 1.6,
                color: 'var(--text)',
                borderLeft: `4px solid ${sentimentColor}`,
                marginBottom: 12,
              }}>
                {feedback.rawText}
              </div>
            )}

            {feedback.sentimentScore != null && (
              <div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>
                  Sentiment: {feedback.sentimentLabel?.replace(/_/g, ' ')} ({feedback.sentimentScore.toFixed(2)})
                </div>
                <div className="sentiment-bar">
                  <div className="sentiment-fill" style={{ width: `${sentimentPct}%`, background: sentimentColor }} />
                </div>
              </div>
            )}
          </div>

          {/* Resolution panel */}
          <div className="mb-16">
            <ResolutionPanel feedback={feedback} onUpdated={setFeedback} />
          </div>

          {/* Timeline */}
          {feedback.workflowEvents && feedback.workflowEvents.length > 0 && (
            <div className="card mb-16">
              <div style={{ fontWeight: 600, marginBottom: 12 }}>Activity Timeline</div>
              <div style={{ position: 'relative' }}>
                {feedback.workflowEvents.map((event, i) => (
                  <div key={event.id} style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: '50%',
                        background: event.eventType === 'SLA_BREACHED' ? '#FEE2E2' :
                          event.eventType === 'ESCALATED' ? '#FEF3C7' :
                          event.eventType === 'RESOLVED' ? '#DCFCE7' : '#EFF6FF',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 14, flexShrink: 0,
                      }}>
                        {event.eventType === 'ACKNOWLEDGED' ? '✓' :
                          event.eventType === 'ASSIGNED' ? '→' :
                          event.eventType === 'ESCALATED' ? '↑' :
                          event.eventType === 'RESOLVED' ? '★' :
                          event.eventType === 'CLOSED' ? '✕' :
                          event.eventType === 'SLA_BREACHED' ? '⚠' : '•'}
                      </div>
                      {i < (feedback.workflowEvents?.length || 0) - 1 && (
                        <div style={{ width: 2, flex: 1, background: 'var(--border)', marginTop: 4 }} />
                      )}
                    </div>
                    <div style={{ flex: 1, paddingBottom: 8 }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{event.eventType.replace(/_/g, ' ')}</div>
                      {event.fromStatus && event.toStatus && (
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                          {event.fromStatus} → {event.toStatus}
                        </div>
                      )}
                      {event.notes && (
                        <div style={{ fontSize: 12, color: 'var(--text)', marginTop: 4 }}>{event.notes}</div>
                      )}
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                        {event.performedBy && `By: ${event.performedBy} · `}
                        {new Date(event.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Communications */}
          {feedback.communications && feedback.communications.length > 0 && (
            <div className="card mb-16">
              <div style={{ fontWeight: 600, marginBottom: 12 }}>Communications</div>
              {feedback.communications.map(comm => (
                <div key={comm.id} style={{
                  padding: '10px 12px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  marginBottom: 8,
                  background: comm.status === 'SENT' ? '#F0FDF4' : 'var(--background)',
                }}>
                  <div className="flex-between">
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{comm.type.replace(/_/g, ' ')}</div>
                    <span style={{
                      fontSize: 11,
                      color: comm.status === 'SENT' ? 'var(--success)' : 'var(--warning)',
                      fontWeight: 600,
                    }}>
                      {comm.status}
                    </span>
                  </div>
                  {comm.subject && <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{comm.subject}</div>}
                  <div style={{ fontSize: 12, marginTop: 4 }}>{comm.body}</div>
                </div>
              ))}
            </div>
          )}

          {/* Coaching Logs */}
          {feedback.coachingLogs && feedback.coachingLogs.length > 0 && (
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 12 }}>Coaching Logs</div>
              {feedback.coachingLogs.map(log => (
                <div key={log.id} style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 6, marginBottom: 8 }}>
                  <div className="flex-between">
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{log.provider?.name || log.providerId}</div>
                    <span style={{ fontSize: 11, color: log.acknowledgedByProvider ? 'var(--success)' : 'var(--warning)' }}>
                      {log.acknowledgedByProvider ? 'Acknowledged' : 'Pending Acknowledgement'}
                    </span>
                  </div>
                  {log.notes && <div style={{ fontSize: 12, marginTop: 4 }}>{log.notes}</div>}
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                    Triggered by: {log.triggeredBy} · {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div>
          <div className="card mb-16">
            <div style={{ fontWeight: 600, marginBottom: 12, fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)' }}>Details</div>
            <table style={{ width: '100%', fontSize: 13 }}>
              <tbody>
                {[
                  ['Assigned To', feedback.assignedTo || '—'],
                  ['Department', feedback.assignedDept || '—'],
                  ['Rating', feedback.overallRating ? `${feedback.overallRating}/5` : '—'],
                  ['Provider', feedback.provider?.name || '—'],
                  ['Procedure', feedback.procedureType?.name || '—'],
                  ['Loyalty Pts', String(feedback.patient?.loyaltyPoints ?? '—')],
                ].map(([label, value]) => (
                  <tr key={label}>
                    <td style={{ color: 'var(--muted)', paddingBottom: 8, paddingRight: 8 }}>{label}</td>
                    <td style={{ fontWeight: 500, paddingBottom: 8 }}>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: 8 }}>
              <SLATimer slaDeadline={feedback.slaDeadline} slaBreached={feedback.slaBreached} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
