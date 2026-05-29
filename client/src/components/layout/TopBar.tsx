import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/feedback': 'Feedback Inbox',
  '/analytics': 'Analytics',
  '/reports': 'Reports',
  '/reports/provider-scorecard': 'Provider Scorecard',
  '/survey/kiosk': 'Survey Kiosk',
  '/settings': 'Settings',
};

export default function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();

  const title = Object.entries(PAGE_TITLES)
    .sort((a, b) => b[0].length - a[0].length)
    .find(([path]) => location.pathname === path || location.pathname.startsWith(path + '/'))?.[1]
    || 'Feedback Management';

  return (
    <header style={{
      background: 'var(--card)',
      borderBottom: '1px solid var(--border)',
      padding: '0 24px',
      height: 60,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 50,
    }}>
      <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text)' }}>{title}</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{
          fontSize: 12,
          color: 'var(--muted)',
          background: 'var(--background)',
          padding: '4px 10px',
          borderRadius: 6,
          border: '1px solid var(--border)',
          fontFamily: 'monospace',
        }}>
          Token: admin-s••••••
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => navigate('/feedback')}
        >
          + New Feedback
        </button>
      </div>
    </header>
  );
}
