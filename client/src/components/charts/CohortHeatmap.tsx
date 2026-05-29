import React from 'react';
import type { CohortData } from '../../types';

interface CohortHeatmapProps {
  data: CohortData[];
}

function npsColor(nps: number): string {
  if (nps >= 50) return '#059669';
  if (nps >= 20) return '#34D399';
  if (nps >= 0) return '#FCD34D';
  if (nps >= -20) return '#F97316';
  return '#DC2626';
}

function textColor(nps: number): string {
  return nps >= 20 || nps < -20 ? 'white' : '#1E293B';
}

export default function CohortHeatmap({ data }: CohortHeatmapProps) {
  // Collect all unique months
  const allMonths = Array.from(
    new Set(data.flatMap(d => d.months.map(m => m.month)))
  ).sort();

  if (data.length === 0) return <div className="empty-state">No cohort data available.</div>;

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="table">
        <thead>
          <tr>
            <th>Procedure Category</th>
            {allMonths.map(m => <th key={m}>{m}</th>)}
          </tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr key={row.category}>
              <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{row.category.replace(/_/g, ' ')}</td>
              {allMonths.map(m => {
                const monthData = row.months.find(md => md.month === m);
                return (
                  <td key={m} style={{ textAlign: 'center' }}>
                    {monthData ? (
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: npsColor(monthData.nps),
                        color: textColor(monthData.nps),
                        fontSize: 13,
                        fontWeight: 600,
                        minWidth: 52,
                      }}>
                        {monthData.nps > 0 ? '+' : ''}{monthData.nps}
                        <div style={{ fontSize: 10, fontWeight: 400, opacity: 0.8 }}>n={monthData.count}</div>
                      </span>
                    ) : (
                      <span style={{ color: 'var(--border)' }}>—</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
