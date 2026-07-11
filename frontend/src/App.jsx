import { useState, useRef } from 'react';
import './index.css';

const AGENT_STEPS = [
  { node: 'dataFetcher',   emoji: '📡', label: 'Fetching real-time market data (Finnhub)' },
  { node: 'researcher',    emoji: '🔍', label: 'Researching company — profile, financials & risks' },
  { node: 'decisionMaker', emoji: '🧠', label: 'Scoring 5 dimensions & making investment decision'  },
];

const SAMPLES = ['Apple', 'Tesla', 'NVIDIA', 'Amazon', 'Microsoft'];

export default function App() {
  const [company, setCompany]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [doneSteps, setDoneSteps] = useState([]);
  const [result, setResult]       = useState(null);
  const [error, setError]         = useState(null);
  const inputRef = useRef(null);

  const handleResearch = async (name) => {
    const query = (name || company).trim();
    if (!query) return;
    if (name) setCompany(name);

    setLoading(true);
    setDoneSteps([]);
    setResult(null);
    setError(null);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/research`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: query }),
      });

      const reader  = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop();

        for (const part of parts) {
          const lines = part.split('\n');
          let eventType = '', eventData = '';
          for (const line of lines) {
            if (line.startsWith('event: ')) eventType = line.slice(7).trim();
            if (line.startsWith('data: '))  eventData = line.slice(6).trim();
          }
          if (!eventType || !eventData) continue;

          const data = JSON.parse(eventData);
          if (eventType === 'step')  setDoneSteps(prev => [...prev, data.node]);
          if (eventType === 'done')  { setResult(data); setLoading(false); }
          if (eventType === 'error') { setError(data.message); setLoading(false); }
        }
      }
    } catch {
      setError('Cannot connect to backend — is it running on port 5000?');
      setLoading(false);
    }
  };

  const runningIdx = loading ? doneSteps.length : -1;

  return (
    <div className="app">

      {/* ── Hero ── */}
      <header className="hero">
        <div className="hero-badge">
          <span className="hero-badge-dot" />
          AI-Powered · Real-Time Data · LangGraph + Groq
        </div>
        <h1>Investment Research<br />Agent</h1>
        <p>Enter any public company. The AI analyses financials, risks &amp; market position — then gives you a clear <strong>Invest</strong> or <strong>Pass</strong> verdict.</p>
      </header>

      {/* ── Search ── */}
      <div className="search-wrap">
        <div className="search-box">
          <span className="search-icon">🔎</span>
          <input
            ref={inputRef}
            type="text"
            placeholder="Enter company name, e.g. Apple, NVIDIA, Tesla..."
            value={company}
            onChange={e => setCompany(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !loading && handleResearch()}
            disabled={loading}
          />
          <button className="search-btn" onClick={() => handleResearch()} disabled={loading || !company.trim()}>
            {loading ? <><span className="spinner" /> Analysing…</> : <>Analyse →</>}
          </button>
        </div>

        <div className="sample-tags">
          <span className="sample-label">Try:</span>
          {SAMPLES.map(s => (
            <button key={s} className="tag" onClick={() => handleResearch(s)} disabled={loading}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="error-box">
          <span>❌</span>
          <span>{error}</span>
        </div>
      )}

      {/* ── Live Agent Feed ── */}
      {(loading || doneSteps.length > 0) && !result && (
        <div className="feed-card">
          <div className="feed-header">
            <span className="feed-header-dot" />
            <span>Agent Progress</span>
          </div>
          {AGENT_STEPS.map((step, idx) => {
            const isDone    = doneSteps.includes(step.node);
            const isRunning = !isDone && idx === runningIdx;
            if (!isDone && !isRunning) return null;
            return (
              <div key={step.node} className="feed-item">
                <div className={`feed-icon-wrap ${isDone ? 'done' : 'running'}`}>
                  {isDone ? '✅' : step.emoji}
                </div>
                <span className={`feed-label ${isDone ? 'done' : ''}`}>{step.label}</span>
                <span className={`feed-status ${isDone ? 'done' : 'running'}`}>
                  {isDone ? 'Done' : <span className="spinner" />}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Result ── */}
      {result && <ResultCard result={result} />}
    </div>
  );
}

/* ── Result Card ───────────────────────────────────────────────────────────── */
function ResultCard({ result }) {
  const isInvest = result.recommendation === 'INVEST';
  const cls      = isInvest ? 'invest' : 'pass';
  const color    = isInvest ? '#10b981' : '#ef4444';
  const score    = result.confidenceScore ?? 0;

  const researchLines = (result.research || '').split('\n');

  return (
    <div className="result-card">

      {/* Verdict Banner */}
      <div className={`verdict-banner ${cls}`}>
        <div className="verdict-top">
          <div className={`verdict-icon ${cls}`}>
            {isInvest ? '📈' : '🚫'}
          </div>
          <div className="verdict-meta">
            <h2>{result.company}</h2>
            <span className={`verdict-label ${cls}`}>
              {isInvest ? '✓ Invest' : '✗ Pass'}
            </span>
          </div>
        </div>

        <div className="confidence-section">
          <div className="confidence-header">
            <span>Overall Score</span>
            <strong style={{ color }}>{score} / 100</strong>
          </div>
          <div className="confidence-bar-bg">
            <div
              className="confidence-bar-fill"
              style={{ width: `${score}%`, background: `linear-gradient(90deg, ${color}88, ${color})` }}
            />
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="stats-row">
        <div className="stat-cell">
          <span className="stat-val" style={{ color: isInvest ? '#10b981' : '#ef4444' }}>
            {isInvest ? 'BUY' : 'AVOID'}
          </span>
          <span className="stat-key">Recommendation</span>
        </div>
        <div className="stat-cell">
          <span className="stat-val" style={{ color: score >= 70 ? '#10b981' : score >= 55 ? '#f59e0b' : '#ef4444' }}>
            {score >= 70 ? 'High' : score >= 55 ? 'Medium' : 'Low'}
          </span>
          <span className="stat-key">Conviction</span>
        </div>
        <div className="stat-cell">
          <span className="stat-val" style={{ color: '#818cf8' }}>5-D</span>
          <span className="stat-key">Scoring Model</span>
        </div>
      </div>

      {/* Investment Thesis */}
      <div className="result-section">
        <div className="section-label">
          <span className="section-label-icon">💡</span>
          Investment Thesis
        </div>
        <p className="decision-text">{result.decision}</p>
      </div>

      {/* Score Breakdown — 5 dimensions */}
      {result.scores && Object.keys(result.scores).length > 0 && (
        <ScoreBreakdown scores={result.scores} />
      )}

      {/* Bull & Bear */}
      {(result.bullCase || result.bearCase) && (
        <div className="result-section">
          <div className="section-label">
            <span className="section-label-icon">⚖️</span>
            Bull vs Bear Case
          </div>
          <div className="bull-bear">
            <div className="bb-box bull">
              <div className="bb-label">🐂 Bull Case</div>
              <p>{result.bullCase}</p>
            </div>
            <div className="bb-box bear">
              <div className="bb-label">🐻 Bear Case</div>
              <p>{result.bearCase}</p>
            </div>
          </div>
        </div>
      )}

      {/* Full Research Report */}
      {result.research && (
        <div className="result-section">
          <div className="section-label">
            <span className="section-label-icon">📋</span>
            Full Research Report
          </div>
          <div className="research-text">
            {researchLines.map((line, i) => {
              if (line.startsWith('## ')) return <h3 key={i} style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '0.95rem', marginTop: i > 0 ? '20px' : 0, marginBottom: '8px' }}>{line.slice(3)}</h3>;
              if (line.startsWith('- '))  return <p key={i} style={{ paddingLeft: '12px', borderLeft: '2px solid rgba(99,102,241,0.3)', marginBottom: '6px' }}>{line.slice(2)}</p>;
              if (line.trim() === '')     return <br key={i} />;
              return <p key={i} style={{ marginBottom: '6px' }}>{line}</p>;
            })}
          </div>
        </div>
      )}

      {/* Live Data Panel — for verification */}
      {result.marketData?.available && <LiveDataPanel data={result.marketData} />}

    </div>
  );
}


/* ── Live Data Panel ───────────────────────────────────────────────────────── */
function LiveDataPanel({ data }) {
  const [open, setOpen] = useState(false);
  const { ticker, fetchedAt, quote, profile, metrics } = data;

  const fmt = (n) => {
    if (n === null || n === undefined || isNaN(Number(n))) return 'N/A';
    const num = Number(n);
    if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (num >= 1e9)  return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6)  return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3)  return `$${(num / 1e3).toFixed(2)}K`;
    return `$${num.toFixed(2)}`;
  };

  const n2  = (v) => (v !== null && v !== undefined && !isNaN(Number(v))) ? Number(v).toFixed(2) : 'N/A';
  const pct = (v) => (v !== null && v !== undefined && !isNaN(Number(v))) ? `${Number(v).toFixed(1)}%` : 'N/A';

  return (
    <div className="result-section" style={{ marginTop: '12px' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: '8px', width: '100%',
          background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)',
          borderRadius: '10px', padding: '10px 14px', cursor: 'pointer', color: '#94a3b8',
          fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase',
        }}
      >
        <span>📡</span>
        <span>Live Data Used — verify against Google Finance</span>
        <span style={{ marginLeft: 'auto', fontSize: '0.75rem' }}>{open ? '▲ Hide' : '▼ Show'}</span>
      </button>

      {open && (
        <div style={{
          marginTop: '10px', background: 'rgba(15,23,42,0.6)',
          border: '1px solid rgba(99,102,241,0.15)', borderRadius: '10px',
          padding: '16px', fontSize: '0.82rem', color: '#94a3b8',
        }}>
          <div style={{ marginBottom: '8px', color: '#6366f1', fontWeight: 700 }}>
            🏷️ Ticker: <span style={{ color: '#f1f5f9' }}>{ticker}</span>
            <span style={{ fontWeight: 400, color: '#475569', marginLeft: '12px', fontSize: '0.75rem' }}>fetched: {fetchedAt}</span>
            <span style={{ fontWeight: 400, color: '#475569', marginLeft: '8px', fontSize: '0.75rem' }}>via Finnhub</span>
          </div>

          {/* Company Profile */}
          {profile && (
            <>
              <div style={{ color: '#6366f1', fontWeight: 600, marginBottom: '6px', marginTop: '10px' }}>Company Profile</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '6px' }}>
                {[
                  ['Name',       profile.name     ?? 'N/A'],
                  ['Industry',   profile.industry  ?? 'N/A'],
                  ['Exchange',   profile.exchange  ?? 'N/A'],
                  ['Market Cap', fmt(profile.marketCap)],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b' }}>{k}</span>
                    <span style={{ color: '#f1f5f9', fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Live Price */}
          {quote && (
            <>
              <div style={{ color: '#6366f1', fontWeight: 600, marginBottom: '6px', marginTop: '14px' }}>Live Price (Real-Time)</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '6px' }}>
                {[
                  ['Current Price', fmt(quote.price)],
                  ['Change Today',  `${Number(quote.changePercent) >= 0 ? '+' : ''}${quote.changePercent ?? 'N/A'}%`],
                  ['Today High',    fmt(quote.high)],
                  ['Today Low',     fmt(quote.low)],
                  ['Prev Close',    fmt(quote.prevClose)],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b' }}>{k}</span>
                    <span style={{ color: '#f1f5f9', fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Valuation & Fundamentals */}
          {metrics && (
            <>
              <div style={{ color: '#6366f1', fontWeight: 600, marginBottom: '6px', marginTop: '14px' }}>Valuation &amp; Fundamentals</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '6px' }}>
                {[
                  ['52-Week High',      fmt(metrics.week52High)],
                  ['52-Week Low',       fmt(metrics.week52Low)],
                  ['P/E Ratio (TTM)',   metrics.peRatio     ? Number(metrics.peRatio).toFixed(1)     : 'N/A'],
                  ['PEG Ratio',         metrics.pegRatio    ? Number(metrics.pegRatio).toFixed(2)    : 'N/A'],
                  ['Price / Book',      metrics.priceToBook ? Number(metrics.priceToBook).toFixed(2) : 'N/A'],
                  ['EPS (Annual)',      fmt(metrics.eps)],
                  ['Beta',              n2(metrics.beta)],
                  ['Dividend Yield',    metrics.dividendYield ? `${Number(metrics.dividendYield).toFixed(2)}%` : 'N/A'],
                  ['Revenue (TTM)',     fmt(metrics.revenueTTM)],
                  ['Gross Profit TTM', fmt(metrics.grossProfitTTM)],
                  ['Profit Margin',    pct(metrics.profitMargin)],
                  ['Operating Margin', pct(metrics.operatingMargin)],
                  ['Gross Margin',     pct(metrics.grossMargin)],
                  ['Return on Equity', pct(metrics.returnOnEquity)],
                  ['Revenue Growth 3Y', metrics.revenueGrowth3Y ? `${Number(metrics.revenueGrowth3Y).toFixed(1)}%` : 'N/A'],
                  ['Revenue Growth 5Y', metrics.revenueGrowth5Y ? `${Number(metrics.revenueGrowth5Y).toFixed(1)}%` : 'N/A'],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b' }}>{k}</span>
                    <span style={{ color: '#f1f5f9', fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          <div style={{ marginTop: '14px', padding: '8px', background: 'rgba(99,102,241,0.06)', borderRadius: '8px', color: '#64748b', fontSize: '0.75rem' }}>
            💡 Cross-check: Search <strong style={{ color: '#94a3b8' }}>{ticker}</strong> on
            <a href={`https://finance.yahoo.com/quote/${ticker}`} target="_blank" rel="noreferrer" style={{ color: '#6366f1', marginLeft: '4px' }}>Yahoo Finance</a> or
            <a href={`https://www.google.com/finance/quote/${ticker}`} target="_blank" rel="noreferrer" style={{ color: '#6366f1', marginLeft: '4px' }}>Google Finance</a>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Score Breakdown ───────────────────────────────────────────────────────── */
const SCORE_DIMS = [
  { key: 'revenueGrowth',   label: 'Revenue Growth',   icon: '📈' },
  { key: 'profitability',   label: 'Profitability',    icon: '💰' },
  { key: 'competitiveMoat', label: 'Competitive Moat', icon: '🏰' },
  { key: 'valuation',       label: 'Valuation',        icon: '⚖️' },
  { key: 'riskProfile',     label: 'Risk Profile',     icon: '🛡️' },
];

function ScoreBreakdown({ scores }) {
  return (
    <div className="result-section">
      <div className="section-label">
        <span className="section-label-icon">📊</span>
        Score Breakdown
        <span style={{ color: '#475569', fontWeight: 400, textTransform: 'none', letterSpacing: 0, fontSize: '0.7rem', marginLeft: '6px' }}>
          (each dimension / 20)
        </span>
      </div>
      <div className="score-dims">
        {SCORE_DIMS.map(({ key, label, icon }) => {
          const val   = scores[key] ?? 0;
          const pct   = (val / 20) * 100;
          const color = pct >= 75 ? '#10b981' : pct >= 50 ? '#6366f1' : pct >= 30 ? '#f59e0b' : '#ef4444';
          return (
            <div key={key} className="score-dim-row">
              <div className="score-dim-label">
                <span>{icon}</span>
                <span>{label}</span>
              </div>
              <div className="score-dim-bar-bg">
                <div className="score-dim-bar-fill" style={{ width: `${pct}%`, background: color }} />
              </div>
              <span className="score-dim-val" style={{ color }}>
                {val}<span style={{ color: '#475569', fontSize: '0.7rem' }}>/20</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
