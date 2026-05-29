import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface SentimentChartProps {
  data: Record<string, number>;
}

const COLORS: Record<string, string> = {
  VERY_POSITIVE: '#059669',
  POSITIVE: '#34D399',
  NEUTRAL: '#94A3B8',
  NEGATIVE: '#F97316',
  VERY_NEGATIVE: '#DC2626',
};

const LABELS: Record<string, string> = {
  VERY_POSITIVE: 'Very Positive',
  POSITIVE: 'Positive',
  NEUTRAL: 'Neutral',
  NEGATIVE: 'Negative',
  VERY_NEGATIVE: 'Very Negative',
};

export default function SentimentChart({ data }: SentimentChartProps) {
  const chartData = Object.entries(data).map(([key, count]) => ({
    label: LABELS[key] || key,
    key,
    count,
  }));

  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={chartData} margin={{ top: 0, right: 0, bottom: 20, left: 0 }}>
        <XAxis dataKey="label" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip
          formatter={(value: number) => [value, 'Count']}
          contentStyle={{ fontSize: 12, borderRadius: 6 }}
        />
        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
          {chartData.map(entry => (
            <Cell key={entry.key} fill={COLORS[entry.key] || '#94A3B8'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
