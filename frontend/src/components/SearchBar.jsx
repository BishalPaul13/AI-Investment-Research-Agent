import React from 'react';
import { Search, ArrowRight, Loader2 } from 'lucide-react';

export default function SearchBar({ company, setCompany, loading, handleResearch, inputRef, samples }) {
  return (
    <div className="search-container">
      <div className="search-box-wrapper">
        <div className="search-icon-wrapper">
          <Search size={20} />
        </div>
        <input
          ref={inputRef}
          type="text"
          className="search-input"
          placeholder="Enter company name, e.g. Apple, NVIDIA, Tesla..."
          value={company}
          onChange={e => setCompany(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !loading && handleResearch()}
          disabled={loading}
        />
        <button className="search-button" onClick={() => handleResearch()} disabled={loading || !company.trim()}>
          {loading ? <><Loader2 size={18} className="spinner-icon" /> Analysing…</> : <>Analyse <ArrowRight size={18} /></>}
        </button>
      </div>

      <div className="sample-tags-wrapper">
        <span className="sample-label">Try:</span>
        {samples.map(s => (
          <button key={s} className="sample-tag" onClick={() => handleResearch(s)} disabled={loading}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
