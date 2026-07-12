import React from 'react';
import { TrendingUp, XCircle, Lightbulb, Scale, FileText } from 'lucide-react';
import ScoreBreakdown from './ScoreBreakdown';
import LiveDataPanel from './LiveDataPanel';

export default function ResultCard({ result }) {
  if (!result) return null;

  const isInvest = result.recommendation === 'INVEST';
  const cls = isInvest ? 'invest' : 'pass';
  const color = isInvest ? 'var(--invest-color)' : 'var(--pass-color)';
  const score = result.confidenceScore ?? 0;
  
  const researchLines = (result.research || '').split('\n');

  return (
    <div className="result-card-container">
      {/* Verdict Banner */}
      <div className={`verdict-banner-area ${cls}`}>
        <div className="verdict-glow" />
        
        <div className="verdict-header">
          <div className={`verdict-icon-box ${cls}`}>
            {isInvest ? <TrendingUp size={32} /> : <XCircle size={32} />}
          </div>
          <div className="verdict-info">
            <h2>{result.company}</h2>
            <div className={`verdict-tag ${cls}`}>
              {isInvest ? 'INVEST' : 'PASS'}
            </div>
          </div>
        </div>

        <div className="score-overview">
          <div className="score-overview-header">
            <span className="score-label">Overall Conviction Score</span>
            <span className="score-value" style={{ color }}>{score} / 100</span>
          </div>
          <div className="score-track">
            <div 
              className="score-fill" 
              style={{ width: `${score}%`, background: `linear-gradient(90deg, transparent, ${color})` }} 
            />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-block">
          <span className="stat-value" style={{ color: isInvest ? 'var(--invest-color)' : 'var(--pass-color)' }}>
            {isInvest ? 'BUY' : 'AVOID'}
          </span>
          <span className="stat-title">Recommendation</span>
        </div>
        <div className="stat-block">
          <span className="stat-value" style={{ color: score >= 70 ? 'var(--invest-color)' : score >= 55 ? '#f59e0b' : 'var(--pass-color)' }}>
            {score >= 70 ? 'HIGH' : score >= 55 ? 'MEDIUM' : 'LOW'}
          </span>
          <span className="stat-title">Conviction</span>
        </div>
        <div className="stat-block">
          <span className="stat-value" style={{ color: '#818cf8' }}>5-D</span>
          <span className="stat-title">Scoring Model</span>
        </div>
      </div>

      {/* Investment Thesis */}
      <div className="content-section">
        <div className="section-heading">
          <div className="section-icon"><Lightbulb size={16} /></div>
          Investment Thesis
        </div>
        <p className="thesis-text">{result.decision}</p>
      </div>

      {/* Score Breakdown */}
      <ScoreBreakdown scores={result.scores} />

      {/* Bull vs Bear */}
      {(result.bullCase || result.bearCase) && (
        <div className="content-section">
          <div className="section-heading">
            <div className="section-icon"><Scale size={16} /></div>
            Bull vs Bear Case
          </div>
          <div className="bull-bear-grid">
            <div className="case-card bull">
              <div className="case-card-title"><TrendingUp size={16} /> Bull Case</div>
              <p>{result.bullCase}</p>
            </div>
            <div className="case-card bear">
              <div className="case-card-title"><TrendingUp size={16} style={{ transform: 'rotate(180deg) scaleX(-1)' }} /> Bear Case</div>
              <p>{result.bearCase}</p>
            </div>
          </div>
        </div>
      )}

      {/* Research Report */}
      {result.research && (
        <div className="content-section">
          <div className="section-heading">
            <div className="section-icon"><FileText size={16} /></div>
            Full Research Report
          </div>
          <div className="report-content">
            {researchLines.map((line, i) => {
              if (line.startsWith('## ')) return <h3 key={i}>{line.slice(3)}</h3>;
              if (line.startsWith('- '))  return <li key={i}>{line.slice(2)}</li>;
              if (line.trim() === '')     return null;
              return <p key={i}>{line}</p>;
            })}
          </div>
        </div>
      )}

      {/* Live Data Panel */}
      <LiveDataPanel data={result.marketData} />
    </div>
  );
}
