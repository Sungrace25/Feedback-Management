import React, { useState } from 'react';
import type { Feedback, FeedbackStatus } from '../../types';
import { updateFeedbackStatus, assignFeedback, escalateFeedback, resolveFeedback } from '../../api/feedback';

interface ResolutionPanelProps {
  feedback: Feedback;
  onUpdated: (f: Feedback) => void;
}

export default function ResolutionPanel({ feedback, onUpdated }: ResolutionPanelProps) {
  const [action, setAction] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [dept, setDept] = useState(feedback.assignedDept || 'ADMIN');
  const [assignedTo, setAssignedTo] = useState(feedback.assignedTo || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      let updated: Feedback;
      if (action === 'acknowledge') {
        updated = await updateFeedbackStatus(feedback.id, 'ACKNOWLEDGED', '', 'admin');
      } else if (action === 'assign') {
        updated = await assignFeedback(feedback.id, dept, assignedTo, notes);
      } else if (action === 'escalate') {
        updated = await escalateFeedback(feedback.id, notes, 'admin');
      } else if (action === 'resolve') {
        updated = await resolveFeedback(feedback.id, notes, 'admin');
      } else {
        return;
      }
      onUpdated(updated);
      setAction(null);
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  const status = feedback.status as FeedbackStatus;

  const DEPTS = ['ADMIN', 'MANAGEMENT', 'DERMATOLOGY', 'PLASTIC_SURGERY', 'COSMETIC'];

  return (
    <div style={{ background: 'var(--background)', borderRadius: 8, padding: 16, border: '1px solid var(--border)' }}>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        Workflow Actions
      </div>

      <div className="flex-center gap-8" style={{ flexWrap: 'wrap', marginBottom: action ? 16 : 0 }}>
        {status === 'NEW' && (
          <button className="btn btn-primary btn-sm" onClick={() => setAction('acknowledge')}>
            ✓ Acknowledge
          </button>
        )}
        {(status === 'ACKNOWLEDGED') && (
          <>
            <button className="btn btn-primary btn-sm" onClick={() => setAction('assign')}>
              → Assign
            </button>
            <button className="btn btn-sm" style={{ borderColor: 'var(--warning)', color: 'var(--warning)' }} onClick={() => setAction('escalate')}>
              ↑ Escalate
            </button>
          </>
        )}
        {status === 'IN_PROGRESS' && (
          <>
            <button className="btn btn-sm" style={{ background: 'var(--success)', color: 'white', borderColor: 'var(--success)' }} onClick={() => setAction('resolve')}>
              ✓ Resolve
            </button>
            <button className="btn btn-sm" style={{ borderColor: 'var(--warning)', color: 'var(--warning)' }} onClick={() => setAction('escalate')}>
              ↑ Escalate
            </button>
          </>
        )}
        {status === 'ESCALATED' && (
          <button className="btn btn-sm" style={{ background: 'var(--success)', color: 'white', borderColor: 'var(--success)' }} onClick={() => setAction('resolve')}>
            ✓ Resolve / De-escalate
          </button>
        )}
        {(status === 'RESOLVED' || status === 'CLOSED') && (
          <span style={{ color: 'var(--muted)', fontSize: 13 }}>
            {status === 'CLOSED' ? 'Ticket closed.' : 'Resolved. Awaiting closure.'}
          </span>
        )}
      </div>

      {action && (
        <div style={{ marginTop: 12, background: 'var(--card)', borderRadius: 6, padding: 12, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, textTransform: 'capitalize' }}>
            {action} Feedback
          </div>

          {action === 'assign' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
              <div>
                <label className="label">Department</label>
                <select className="select" value={dept} onChange={e => setDept(e.target.value)} style={{ width: '100%' }}>
                  {DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Assigned To</label>
                <input className="input" value={assignedTo} onChange={e => setAssignedTo(e.target.value)} placeholder="Staff name" />
              </div>
            </div>
          )}

          {action !== 'acknowledge' && (
            <div style={{ marginBottom: 10 }}>
              <label className="label">Notes</label>
              <textarea
                className="input"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={2}
                placeholder="Add notes..."
                style={{ resize: 'vertical' }}
              />
            </div>
          )}

          {error && <div className="error-state" style={{ marginBottom: 8, padding: '8px 12px', fontSize: 12 }}>{error}</div>}

          <div className="flex-center gap-8">
            <button className="btn btn-primary btn-sm" onClick={handleSubmit} disabled={loading}>
              {loading ? 'Processing...' : 'Confirm'}
            </button>
            <button className="btn btn-sm" onClick={() => { setAction(null); setError(''); }}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
