import React from 'react';

interface RatingScaleProps {
  min?: number;
  max?: number;
  value?: number;
  onChange: (v: number) => void;
}

export default function RatingScale({ min = 1, max = 5, value, onChange }: RatingScaleProps) {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {Array.from({ length: max - min + 1 }, (_, i) => min + i).map(n => (
        <button
          key={n}
          onClick={() => onChange(n)}
          style={{
            width: 48,
            height: 48,
            borderRadius: 8,
            border: '2px solid',
            borderColor: value === n ? 'var(--accent)' : 'var(--border)',
            background: value === n ? 'var(--accent)' : 'var(--card)',
            color: value === n ? 'white' : 'var(--text)',
            fontWeight: 700,
            fontSize: 18,
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
        >
          {n <= 5 ? '★'.repeat(n) : n}
        </button>
      ))}
    </div>
  );
}
