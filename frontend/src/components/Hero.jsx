import React from 'react';
import { Sparkles } from 'lucide-react';

export default function Hero() {
  return (
    <header className="hero">
      <div className="hero-badge">
        <span className="hero-badge-dot" />
        <Sparkles size={14} style={{ marginRight: 4 }} />
        AI-Powered · Real-Time Data · LangGraph + Groq
      </div>
      <h1>Investment Research<br />Agent</h1>
      <p>Enter any public company. The AI analyses financials, risks &amp; market position — then gives you a clear <strong>Invest</strong> or <strong>Pass</strong> verdict.</p>
    </header>
  );
}
