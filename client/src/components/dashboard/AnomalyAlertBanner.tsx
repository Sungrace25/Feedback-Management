import React from 'react';
import type { AnomalyAlert } from '../../types';

interface AnomalyAlertBannerProps {
  alerts: AnomalyAlert[];
}

export default function AnomalyAlertBanner({ alerts }: AnomalyAlertBannerProps) {
  if (alerts.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {alerts.map(alert => (
        <div key={alert.id} style={{
          background: '#FEF2F2',
          border: '1px solid #FCA5A5',
          borderLeft: '4px solid #DC2626',
          borderRadius: 8,
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12,
        }}>
          <span style={{ fontSize: 20 }}>⚠</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, color: '#DC2626', fontSize: 13 }}>
              {alert.alertType.replace(/_/g, ' ')}
            </div>
            <div style={{ color: '#7F1D1D', fontSize: 13, marginTop: 2 }}>
              {alert.description}
            </div>
            <div style={{ color: '#B91C1C', fontSize: 11, marginTop: 4 }}>
              Detected: {new Date(alert.detectedAt).toLocaleDateString()} &bull;
              Actual: {alert.actual.toFixed(2)} &bull; Threshold: {alert.threshold.toFixed(2)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
