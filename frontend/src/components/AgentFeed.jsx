import React from 'react';
import { CheckCircle2, Loader2, Database, Search, BrainCircuit } from 'lucide-react';

export default function AgentFeed({ loading, doneSteps, runningIdx }) {
  const AGENT_STEPS = [
    { node: 'dataFetcher',   icon: Database,     label: 'Fetching real-time market data (Finnhub)' },
    { node: 'researcher',    icon: Search,       label: 'Researching company — profile, financials & risks' },
    { node: 'decisionMaker', icon: BrainCircuit, label: 'Scoring 5 dimensions & making investment decision'  },
  ];

  if (!loading && doneSteps.length === 0) return null;

  return (
    <div className="feed-container">
      <div className="feed-header">
        <div className="hero-badge-dot" style={{ background: '#a5b4fc', boxShadow: '0 0 10px #a5b4fc', width: 8, height: 8 }} />
        <span className="feed-title">Agent Progress</span>
      </div>
      {AGENT_STEPS.map((step, idx) => {
        const isDone    = doneSteps.includes(step.node);
        const isRunning = !isDone && idx === runningIdx;
        if (!isDone && !isRunning) return null;
        
        const Icon = step.icon;

        return (
          <div key={step.node} className="feed-item">
            <div className={`feed-icon-container ${isDone ? 'done' : 'running'}`}>
              {isDone ? <CheckCircle2 size={20} /> : <Icon size={20} />}
            </div>
            <span className={`feed-label ${isDone ? 'done' : ''}`}>{step.label}</span>
            <span className={`feed-status-badge ${isDone ? 'done' : 'running'}`}>
              {isDone ? 'Done' : <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Loader2 size={12} className="spinner-icon"/> Running</span>}
            </span>
          </div>
        );
      })}
    </div>
  );
}
