import React from 'react';
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts';

interface TrendSparklineProps {
  data: Array<{ value: number; label?: string }>;
  color?: string;
}

export default function TrendSparkline({ data, color = '#2563EB' }: TrendSparklineProps) {
  return (
    <ResponsiveContainer width="100%" height={48}>
      <LineChart data={data}>
        <Tooltip
          contentStyle={{ fontSize: 11, borderRadius: 4, padding: '4px 8px' }}
          formatter={(value: number) => [value, '']}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
