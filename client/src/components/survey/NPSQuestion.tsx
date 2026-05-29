import React from 'react';

interface NPSQuestionProps {
  value?: number;
  onChange: (v: number) => void;
}

export default function NPSQuestion({ value, onChange }: NPSQuestionProps) {
  return (
    <div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        {Array.from({ length: 11 }, (_, i) => (
          <button
            key={i}
            onClick={() => onChange(i)}
            style={{
              width: 42,
              height: 42,
              borderRadius: 8,
              border: '2px solid',
              borderColor: value === i ? 'var(--primary)' : 'var(--border)',
              background: value === i ? 'var(--primary)' : 'var(--card)',
              color: value === i ? 'white' : 'var(--text)',
              fontWeight: 600,
              fontSize: 15,
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {i}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}>
        <span>Not at all likely</span>
        <span>Extremely likely</span>
      </div>
    </div>
  );
}
