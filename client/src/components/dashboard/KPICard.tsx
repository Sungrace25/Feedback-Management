import React from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: { direction: 'up' | 'down'; percent: number };
  color?: string;
}

export default function KPICard({ title, value, subtitle, trend, color }: KPICardProps) {
  return (
    <div className="card" style={{ padding: '20px' }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        {title}
      </div>
      <div style={{ fontSize: 32, fontWeight: 700, color: color || 'var(--text)', marginTop: 8, lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
        {trend && (
          <span style={{
            fontSize: 12,
            fontWeight: 600,
            color: trend.direction === 'up' ? 'var(--success)' : 'var(--danger)',
          }}>
            {trend.direction === 'up' ? '▲' : '▼'} {trend.percent}%
          </span>
        )}
        {subtitle && (
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{subtitle}</span>
        )}
      </div>
    </div>
  );
}
