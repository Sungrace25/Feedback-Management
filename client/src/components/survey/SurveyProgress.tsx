import React from 'react';

interface SurveyProgressProps {
  current: number;
  total: number;
}

export default function SurveyProgress({ current, total }: SurveyProgressProps) {
  const pct = total > 0 ? (current / total) * 100 : 0;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12, color: 'var(--muted)' }}>
        <span>Question {current} of {total}</span>
        <span>{Math.round(pct)}% complete</span>
      </div>
      <div style={{ background: 'var(--border)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--primary)', transition: 'width 0.3s', borderRadius: 4 }} />
      </div>
    </div>
  );
}
