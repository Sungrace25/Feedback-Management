import React from 'react';

interface TextQuestionProps {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
}

export default function TextQuestion({ value, onChange, maxLength = 500 }: TextQuestionProps) {
  return (
    <div>
      <textarea
        className="input"
        value={value}
        onChange={e => onChange(e.target.value.slice(0, maxLength))}
        rows={4}
        maxLength={maxLength}
        style={{ resize: 'vertical' }}
        placeholder="Type your answer here..."
      />
      <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
        {value.length}/{maxLength}
      </div>
    </div>
  );
}
