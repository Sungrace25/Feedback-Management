import React from 'react';

interface NPSGaugeProps {
  score: number;
}

export default function NPSGauge({ score }: NPSGaugeProps) {
  // Score is -100 to 100
  const clampedScore = Math.max(-100, Math.min(100, score));
  // Angle: -90deg = leftmost (score=-100), 90deg = rightmost (score=100)
  const angle = (clampedScore / 100) * 90; // degrees from center
  const color = clampedScore < 0 ? '#DC2626' : clampedScore < 30 ? '#D97706' : '#059669';

  // SVG semicircle params
  const cx = 100, cy = 100, r = 75;
  const startAngle = 180; // left
  const endAngle = 0;     // right

  // Draw background arc (180 to 0 deg)
  const bgPath = describeArc(cx, cy, r, 180, 0);

  // Fill arc based on score: leftmost = -100, center = 0, rightmost = 100
  const fillEnd = 90 - angle; // 90 is center, angle goes left or right
  const fillPath = describeArc(cx, cy, r, 180, fillEnd);

  // Needle angle: starts at 270deg (pointing up at center)
  const needleAngle = 270 + angle; // 270=up, 270+90=right, 270-90=left
  const needleRad = (needleAngle * Math.PI) / 180;
  const nx = cx + 65 * Math.cos(needleRad);
  const ny = cy + 65 * Math.sin(needleRad);

  return (
    <div style={{ textAlign: 'center' }}>
      <svg width="200" height="120" viewBox="0 0 200 120">
        {/* Background arc */}
        <path d={bgPath} fill="none" stroke="#E2E8F0" strokeWidth="16" strokeLinecap="round" />
        {/* Colored fill arc */}
        <path d={fillPath} fill="none" stroke={color} strokeWidth="16" strokeLinecap="round" />
        {/* Needle */}
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="5" fill="#1E293B" />
        {/* Score text */}
        <text x={cx} y={cy - 15} textAnchor="middle" fontSize="22" fontWeight="700" fill={color}>
          {clampedScore > 0 ? '+' : ''}{clampedScore}
        </text>
        <text x={cx} y={cy - 2} textAnchor="middle" fontSize="10" fill="#64748B">NPS SCORE</text>
        {/* Labels */}
        <text x="22" y="108" fontSize="9" fill="#94A3B8">-100</text>
        <text x="92" y="30" fontSize="9" fill="#94A3B8">0</text>
        <text x="165" y="108" fontSize="9" fill="#94A3B8">100</text>
      </svg>
    </div>
  );
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArcFlag = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}
