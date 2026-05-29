import React, { useEffect, useState } from 'react';
import { getTemplates } from '../api/surveys';
import type { SurveyTemplate } from '../types';

const SLA_RULES = [
  { severity: 'CRITICAL', hours: 2, color: '#DC2626' },
  { severity: 'HIGH', hours: 24, color: '#D97706' },
  { severity: 'MEDIUM', hours: 72, color: '#854D0E' },
  { severity: 'LOW', hours: 168, color: '#166534' },
];

const ROUTING_RULES = [
  { categories: 'COMPLAINT, STAFF_BEHAVIOR', department: 'MANAGEMENT' },
  { categories: 'FACILITY_ENVIRONMENT, SCHEDULING_WAIT_TIMES, PRICING_TRANSPARENCY', department: 'ADMIN' },
  { categories: 'CLINICAL_OUTCOMES, POST_CARE_SUPPORT', department: 'DERMATOLOGY (or procedure dept)' },
  { categories: 'GENERAL_EXPERIENCE (fallback)', department: 'ADMIN' },
];

export default function Settings() {
  const [templates, setTemplates] = useState<SurveyTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTemplates().then(setTemplates).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Settings</h1>
        <p>Clinic configuration, survey templates, and system rules</p>
      </div>

      <div className="grid-2 mb-24">
        {/* Clinic Info */}
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16 }}>Clinic Information</div>
          <table style={{ width: '100%', fontSize: 13 }}>
            <tbody>
              {[
                ['Clinic Name', 'Lumina Aesthetic Clinic'],
                ['Address', '9400 Brighton Way, Beverly Hills, CA 90210'],
                ['Phone', '+1 (310) 555-0100'],
                ['Admin Token', 'admin-s•••••• (masked)'],
                ['Database', 'SQLite (file:./dev.db)'],
                ['Port', '3001'],
              ].map(([label, value]) => (
                <tr key={label}>
                  <td style={{ color: 'var(--muted)', paddingBottom: 10, paddingRight: 16 }}>{label}</td>
                  <td style={{ fontWeight: 500, paddingBottom: 10 }}>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* SLA Rules */}
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16 }}>SLA Response Rules</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {SLA_RULES.map(rule => (
              <div key={rule.severity} style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderRadius: 6,
                background: 'var(--background)',
                border: `1px solid ${rule.color}30`,
              }}>
                <div style={{ fontWeight: 600, color: rule.color }}>{rule.severity}</div>
                <div style={{ fontSize: 13 }}>
                  Respond within <strong>{rule.hours}h</strong>
                  <span style={{ color: 'var(--muted)', marginLeft: 6 }}>
                    ({rule.hours < 24 ? `${rule.hours}hr` : `${rule.hours / 24}d`})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Routing Rules */}
      <div className="card mb-24">
        <div style={{ fontWeight: 600, marginBottom: 16 }}>Feedback Routing Rules</div>
        <table className="table">
          <thead>
            <tr>
              <th>Categories</th>
              <th>Routes To</th>
            </tr>
          </thead>
          <tbody>
            {ROUTING_RULES.map(rule => (
              <tr key={rule.department}>
                <td style={{ fontSize: 13 }}>{rule.categories}</td>
                <td>
                  <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{rule.department}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Survey Templates */}
      <div className="card">
        <div style={{ fontWeight: 600, marginBottom: 16 }}>Active Survey Templates ({templates.length})</div>
        {loading ? (
          <div className="loading">Loading templates...</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Touchpoint</th>
                <th>Channel</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {templates.map(t => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 500 }}>{t.name}</td>
                  <td style={{ fontSize: 13, color: 'var(--muted)' }}>{t.touchpoint.replace(/_/g, ' ')}</td>
                  <td style={{ fontSize: 13 }}>{t.channel}</td>
                  <td>
                    <span style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: t.isActive ? 'var(--success)' : 'var(--muted)',
                      background: t.isActive ? '#DCFCE7' : 'var(--background)',
                      padding: '2px 8px',
                      borderRadius: 12,
                    }}>
                      {t.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
