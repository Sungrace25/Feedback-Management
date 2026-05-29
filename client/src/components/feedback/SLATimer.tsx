import React, { useEffect, useState } from 'react';

interface SLATimerProps {
  slaDeadline?: string | null;
  slaBreached: boolean;
}

export default function SLATimer({ slaDeadline, slaBreached }: SLATimerProps) {
  const [timeLeft, setTimeLeft] = useState('');
  const [isRed, setIsRed] = useState(false);

  useEffect(() => {
    if (!slaDeadline) return;

    const update = () => {
      const now = Date.now();
      const deadline = new Date(slaDeadline).getTime();
      const diff = deadline - now;

      if (diff <= 0 || slaBreached) {
        setTimeLeft('BREACHED');
        setIsRed(true);
        return;
      }

      const hours = Math.floor(diff / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      setIsRed(diff < 3600000); // red if less than 1 hour
      setTimeLeft(`${hours}h ${minutes}m`);
    };

    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, [slaDeadline, slaBreached]);

  if (!slaDeadline) return null;

  return (
    <span style={{
      fontSize: 12,
      fontWeight: 600,
      color: isRed ? 'var(--danger)' : 'var(--muted)',
      background: isRed ? '#FEE2E2' : 'var(--background)',
      padding: '2px 8px',
      borderRadius: 4,
      border: `1px solid ${isRed ? '#FCA5A5' : 'var(--border)'}`,
    }}>
      ⏱ {timeLeft}
    </span>
  );
}
