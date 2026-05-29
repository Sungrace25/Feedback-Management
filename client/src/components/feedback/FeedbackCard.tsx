import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { Feedback } from '../../types';
import SeverityBadge from './SeverityBadge';
import SLATimer from './SLATimer';
import CategoryTag from './CategoryTag';

interface FeedbackCardProps {
  feedback: Feedback;
}

export default function FeedbackCard({ feedback }: FeedbackCardProps) {
  const navigate = useNavigate();

  let categories: string[] = [];
  try { categories = JSON.parse(feedback.categories); } catch { categories = []; }

  const npsColor = feedback.npsScore == null ? 'var(--muted)' :
    feedback.npsScore >= 9 ? 'var(--success)' :
    feedback.npsScore >= 7 ? 'var(--warning)' : 'var(--danger)';

  return (
    <div
      className="card"
      onClick={() => navigate(`/feedback/${feedback.id}`)}
      style={{ cursor: 'pointer', marginBottom: 12, transition: 'box-shadow 0.15s' }}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)')}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}
    >
      <div className="flex-between" style={{ marginBottom: 10 }}>
        <div className="flex-center gap-8">
          <SeverityBadge severity={feedback.severity} />
          <span className={`badge badge-${feedback.status.toLowerCase()}`}>{feedback.status.replace(/_/g, ' ')}</span>
        </div>
        <div className="flex-center gap-8">
          <SLATimer slaDeadline={feedback.slaDeadline} slaBreached={feedback.slaBreached} />
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
            {new Date(feedback.receivedAt).toLocaleDateString()}
          </span>
        </div>
      </div>

      <div className="flex-between" style={{ marginBottom: 8 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>
            {feedback.patient?.externalRef || feedback.patient?.email || 'Anonymous'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
            {feedback.touchpoint.replace(/_/g, ' ')} &bull; {feedback.channel} &bull; {feedback.procedureType?.name || 'N/A'}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          {feedback.npsScore != null && (
            <div style={{ fontSize: 24, fontWeight: 700, color: npsColor }}>
              {feedback.npsScore}
            </div>
          )}
          {feedback.npsScore != null && (
            <div style={{ fontSize: 10, color: 'var(--muted)' }}>NPS</div>
          )}
        </div>
      </div>

      {feedback.rawText && (
        <div style={{
          fontSize: 13,
          color: 'var(--muted)',
          marginBottom: 10,
          lineHeight: 1.4,
          overflow: 'hidden',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
        }}>
          {feedback.rawText}
        </div>
      )}

      <div className="flex-center gap-8" style={{ flexWrap: 'wrap' }}>
        {categories.slice(0, 3).map(cat => (
          <CategoryTag key={cat} category={cat} />
        ))}
        {feedback.assignedDept && (
          <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 'auto' }}>
            → {feedback.assignedDept}
          </span>
        )}
      </div>
    </div>
  );
}
