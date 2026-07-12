import React from 'react';
import { TrendingUp, Coins, ShieldCheck, Scale, ShieldAlert } from 'lucide-react';

const SCORE_DIMS = [
  { key: 'revenueGrowth',   label: 'Revenue Growth',   icon: TrendingUp },
  { key: 'profitability',   label: 'Profitability',    icon: Coins },
  { key: 'competitiveMoat', label: 'Competitive Moat', icon: ShieldCheck },
  { key: 'valuation',       label: 'Valuation',        icon: Scale },
  { key: 'riskProfile',     label: 'Risk Profile',     icon: ShieldAlert },
];

export default function ScoreBreakdown({ scores }) {
  if (!scores || Object.keys(scores).length === 0) return null;

  return (
    <div className="content-section">
      <div className="section-heading">
        <div className="section-icon"><TrendingUp size={16} /></div>
        Score Breakdown <span style={{ textTransform: 'none', color: 'var(--text-dim)', fontWeight: 500, fontSize: '0.75rem', marginLeft: 8 }}>(Max 20 per dimension)</span>
      </div>
      <div className="breakdown-list">
        {SCORE_DIMS.map(({ key, label, icon: Icon }) => {
          const val   = scores[key] ?? 0;
          const pct   = (val / 20) * 100;
          const color = pct >= 75 ? 'var(--invest-color)' : pct >= 50 ? '#818cf8' : pct >= 30 ? '#f59e0b' : 'var(--pass-color)';
          return (
            <div key={key} className="breakdown-row">
              <div className="breakdown-label">
                <Icon size={16} style={{ color: 'var(--text-dim)' }} />
                <span>{label}</span>
              </div>
              <div className="breakdown-track">
                <div className="breakdown-fill" style={{ width: `${pct}%`, background: color, boxShadow: `0 0 10px ${color}88` }} />
              </div>
              <span className="breakdown-value" style={{ color }}>
                {val}<span>/20</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
