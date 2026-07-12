import React, { useState, useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import './index.css';

import Hero from './components/Hero';
import SearchBar from './components/SearchBar';
import AgentFeed from './components/AgentFeed';
import ResultCard from './components/ResultCard';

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
    <div className="app-container">
      <Hero />
      
      <SearchBar 
        company={company}
        setCompany={setCompany}
        loading={loading}
        handleResearch={handleResearch}
        inputRef={inputRef}
        samples={SAMPLES}
      />

      {error && (
        <div className="error-banner">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      <AgentFeed 
        loading={loading}
        doneSteps={doneSteps}
        runningIdx={runningIdx}
      />

      <ResultCard result={result} />
    </div>
  );
}
