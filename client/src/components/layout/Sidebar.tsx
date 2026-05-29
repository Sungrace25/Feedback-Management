import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: '◉' },
  { path: '/feedback', label: 'Feedback Inbox', icon: '✉' },
  { path: '/analytics', label: 'Analytics', icon: '◈' },
  { path: '/reports', label: 'Reports', icon: '▤' },
  { path: '/reports/provider-scorecard', label: 'Provider Scorecard', icon: '◎' },
  { path: '/survey/kiosk', label: 'Survey Kiosk', icon: '✦' },
  { path: '/settings', label: 'Settings', icon: '⚙' },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside style={{
      width: 'var(--sidebar-width)',
      background: '#1E293B',
      color: '#CBD5E1',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
      height: '100vh',
      position: 'fixed',
      left: 0,
      top: 0,
      zIndex: 100,
      overflowY: 'auto',
    }}>
      <div style={{ padding: '20px 16px', borderBottom: '1px solid #334155' }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#F1F5F9', letterSpacing: '-0.3px' }}>
          ✦ Lumina
        </div>
        <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
          Aesthetic Clinic
        </div>
      </div>

      <nav style={{ padding: '12px 0', flex: 1 }}>
        {NAV_ITEMS.map(item => {
          const isActive = item.path === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(item.path);

          return (
            <NavLink
              key={item.path}
              to={item.path}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 16px',
                color: isActive ? '#F1F5F9' : '#94A3B8',
                textDecoration: 'none',
                fontSize: 14,
                background: isActive ? '#2563EB20' : 'transparent',
                borderLeft: isActive ? '3px solid #2563EB' : '3px solid transparent',
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 16, width: 20, textAlign: 'center' }}>{item.icon}</span>
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div style={{ padding: '16px', borderTop: '1px solid #334155', fontSize: 11, color: '#475569' }}>
        Feedback Mgmt v1.0
      </div>
    </aside>
  );
}
