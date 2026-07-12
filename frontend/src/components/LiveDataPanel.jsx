import React, { useState } from 'react';
import { Activity, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

export default function LiveDataPanel({ data }) {
  const [open, setOpen] = useState(false);
  if (!data?.available) return null;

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
    <div className="content-section" style={{ borderBottom: 'none' }}>
      <button className="live-data-toggle" onClick={() => setOpen(o => !o)}>
        <div className="toggle-left">
          <Activity size={18} style={{ color: '#a5b4fc' }} />
          <span>Live Data Source (Finnhub)</span>
        </div>
        <div className="toggle-right">
          {open ? 'Hide Details' : 'Show Details'}
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {open && (
        <div className="data-panel-content">
          <div className="data-meta">
            Ticker: <strong>{ticker}</strong>
            <span style={{ marginLeft: 16 }}>Fetched: {fetchedAt}</span>
          </div>

          {profile && (
            <>
              <div className="data-grid-title">Company Profile</div>
              <div className="data-grid">
                {[
                  ['Name', profile.name ?? 'N/A'],
                  ['Industry', profile.industry ?? 'N/A'],
                  ['Exchange', profile.exchange ?? 'N/A'],
                  ['Market Cap', fmt(profile.marketCap)],
                ].map(([k, v]) => (
                  <div key={k} className="data-item">
                    <span className="data-key">{k}</span>
                    <span className="data-val">{v}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {quote && (
            <>
              <div className="data-grid-title" style={{ marginTop: 24 }}>Live Price (Real-Time)</div>
              <div className="data-grid">
                {[
                  ['Current Price', fmt(quote.price)],
                  ['Change Today', `${Number(quote.changePercent) >= 0 ? '+' : ''}${quote.changePercent ?? 'N/A'}%`],
                  ['Today High', fmt(quote.high)],
                  ['Today Low', fmt(quote.low)],
                  ['Prev Close', fmt(quote.prevClose)],
                ].map(([k, v]) => (
                  <div key={k} className="data-item">
                    <span className="data-key">{k}</span>
                    <span className="data-val">{v}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {metrics && (
            <>
              <div className="data-grid-title" style={{ marginTop: 24 }}>Fundamentals & Valuation</div>
              <div className="data-grid">
                {[
                  ['52-Week High', fmt(metrics.week52High)],
                  ['52-Week Low', fmt(metrics.week52Low)],
                  ['P/E Ratio (TTM)', n2(metrics.peRatio)],
                  ['PEG Ratio', n2(metrics.pegRatio)],
                  ['Price / Book', n2(metrics.priceToBook)],
                  ['EPS (Annual)', fmt(metrics.eps)],
                  ['Beta', n2(metrics.beta)],
                  ['Dividend Yield', metrics.dividendYield ? `${Number(metrics.dividendYield).toFixed(2)}%` : 'N/A'],
                  ['Revenue (TTM)', fmt(metrics.revenueTTM)],
                  ['Gross Profit', fmt(metrics.grossProfitTTM)],
                  ['Profit Margin', pct(metrics.profitMargin)],
                  ['Operating Margin', pct(metrics.operatingMargin)],
                  ['Gross Margin', pct(metrics.grossMargin)],
                  ['ROE', pct(metrics.returnOnEquity)],
                  ['Rev Growth 3Y', metrics.revenueGrowth3Y ? `${Number(metrics.revenueGrowth3Y).toFixed(1)}%` : 'N/A'],
                ].map(([k, v]) => (
                  <div key={k} className="data-item">
                    <span className="data-key">{k}</span>
                    <span className="data-val">{v}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="data-footer">
            <ExternalLink size={14} />
            Cross-check: Search <strong>{ticker}</strong> on 
            <a href={`https://finance.yahoo.com/quote/${ticker}`} target="_blank" rel="noreferrer">Yahoo Finance</a> or 
            <a href={`https://www.google.com/finance/quote/${ticker}`} target="_blank" rel="noreferrer">Google Finance</a>
          </div>
        </div>
      )}
    </div>
  );
}
