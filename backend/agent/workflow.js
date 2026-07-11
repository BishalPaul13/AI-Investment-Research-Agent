import { ChatGroq } from '@langchain/groq';
import { StateGraph, END } from '@langchain/langgraph';
import { HumanMessage } from '@langchain/core/messages';
import { fetchMarketData, formatMarketDataForPrompt } from './dataFetcher.js';

// ── State shape ───────────────────────────────────────────────────────────────
const graphState = {
  companyName:    { value: (a, b) => b ?? a, default: () => '' },
  marketData:     { value: (a, b) => b ?? a, default: () => null }, // live data
  research:       { value: (a, b) => b ?? a, default: () => '' },
  decision:       { value: (a, b) => b ?? a, default: () => '' },
  recommendation: { value: (a, b) => b ?? a, default: () => '' },
  confidenceScore:{ value: (a, b) => b ?? a, default: () => 0 },
  scores:         { value: (a, b) => b ?? a, default: () => ({}) },
  bullCase:       { value: (a, b) => b ?? a, default: () => '' },
  bearCase:       { value: (a, b) => b ?? a, default: () => '' },
};

// ── LLM ───────────────────────────────────────────────────────────────────────
function getLLM() {
  return new ChatGroq({
    model: 'llama-3.3-70b-versatile',
    apiKey: process.env.GROQ_API_KEY,
    temperature: 0.3,
  });
}

// ── NODE 0: Data Fetcher ──────────────────────────────────────────────────────
// Fetches live stock price, market cap, P/E, revenue trend, etc.
// before handing off to the LLM — so analysis is grounded in real numbers.
async function dataFetcherNode(state) {
  const marketData = await fetchMarketData(state.companyName);
  return { marketData };
}

// ── NODE 1: Researcher ────────────────────────────────────────────────────────
async function researcherNode(state) {
  const llm = getLLM();
  const liveDataBlock = formatMarketDataForPrompt(state.marketData);

  const prompt = `You are a senior equity research analyst. Research the company: "${state.companyName}"

REAL-TIME MARKET DATA (use these numbers as your primary source of truth):
${liveDataBlock}

Using the live data above, provide a complete research report with these three sections:

## Company Profile
What the company does, its sector, key products, and business model (3-4 sentences).

## Financial Analysis
Analyse the ACTUAL numbers from the live data: revenue size & quarterly trend, profit margins, 
P/E vs typical industry norms, and whether the current price is above or below the analyst target.
Use specific figures from the live data (e.g. "$X.XXB revenue TTM, +X% quarterly growth") (3-4 sentences).

## Key Risks
List the top 3 risks in this format:
- Risk Name [HIGH/MEDIUM/LOW]: one sentence explanation

Be factual. Prioritise the live data over your training knowledge. Acknowledge if data is limited.`;

  const response = await llm.invoke([new HumanMessage(prompt)]);
  return { research: response.content };
}

// ── NODE 2: Decision Maker ────────────────────────────────────────────────────
// Scores 5 dimensions (each 0–20) then sums them → 0–100 confidence score.
async function decisionMakerNode(state) {
  const llm = getLLM();
  const liveDataBlock = formatMarketDataForPrompt(state.marketData);

  const prompt = `You are a Chief Investment Officer scoring an investment opportunity.

REAL-TIME MARKET DATA:
${liveDataBlock}

RESEARCH REPORT:
${state.research}

Score this company on EACH of these 5 dimensions using the REAL numbers above. Be STRICT and realistic:

1. revenueGrowth (0-20): Based on the actual quarterly revenue trend shown above.
   0=declining  |  5=stagnant  |  10=slow growth  |  15=solid growth  |  20=rapid/accelerating

2. profitability (0-20): Based on actual profit margin and ROE from the live data.
   0=burning cash  |  5=breakeven  |  10=thin margins  |  15=healthy  |  20=exceptional margins

3. competitiveMoat (0-20): How defensible is the business?
   0=pure commodity  |  5=weak  |  10=some advantages  |  15=strong moat  |  20=dominant/unassailable

4. valuation (0-20): Based on real P/E ratio, PEG ratio, Price/Book, and current price vs analyst target.
   0=massively overvalued  |  5=expensive  |  10=fairly valued  |  15=attractive  |  20=significantly undervalued

5. riskProfile (0-20): Based on Beta, 52-week range volatility, and key risks in the research.
   0=existential risks  |  5=high risks  |  10=moderate  |  15=manageable  |  20=low risk, stable

Calibration guidance (total score):
- Struggling company: 20-40
- Average company: 40-55
- Good company: 55-70
- Great company: 70-82
- Exceptional rare case: 82-95
- Almost nothing deserves 90+

INVEST if total >= 55, PASS if total < 55.

Respond ONLY in this exact JSON (no markdown, no extra text):
{
  "scores": {
    "revenueGrowth":   <0-20>,
    "profitability":   <0-20>,
    "competitiveMoat": <0-20>,
    "valuation":       <0-20>,
    "riskProfile":     <0-20>
  },
  "recommendation": "INVEST" or "PASS",
  "decision": "<2-3 sentences citing specific real numbers from the live data to justify the verdict>",
  "bullCase": "<one sentence: strongest upside argument backed by a real data point>",
  "bearCase": "<one sentence: biggest downside risk backed by a real data point>"
}`;

  const response = await llm.invoke([new HumanMessage(prompt)]);

  let parsed;
  try {
    const cleaned = response.content.replace(/```json|```/g, '').trim();
    parsed = JSON.parse(cleaned);
  } catch {
    parsed = {
      scores: { revenueGrowth: 10, profitability: 10, competitiveMoat: 10, valuation: 10, riskProfile: 10 },
      recommendation: 'PASS',
      decision: response.content.slice(0, 300),
      bullCase: 'Requires further analysis.',
      bearCase: 'Insufficient data for a confident call.',
    };
  }

  // Sum the 5 scores — this IS the confidence score (naturally 0-100)
  const s = parsed.scores || {};
  const confidenceScore = Math.min(100, Math.max(0,
    (s.revenueGrowth   || 0) +
    (s.profitability   || 0) +
    (s.competitiveMoat || 0) +
    (s.valuation       || 0) +
    (s.riskProfile     || 0)
  ));

  return {
    recommendation: parsed.recommendation,
    confidenceScore,
    scores: s,
    decision: parsed.decision,
    bullCase: parsed.bullCase,
    bearCase: parsed.bearCase,
  };
}

// ── Build Graph ───────────────────────────────────────────────────────────────
function buildGraph() {
  const graph = new StateGraph({ channels: graphState });
  graph.addNode('dataFetcher',   dataFetcherNode);
  graph.addNode('researcher',    researcherNode);
  graph.addNode('decisionMaker', decisionMakerNode);
  graph.setEntryPoint('dataFetcher');
  graph.addEdge('dataFetcher',   'researcher');
  graph.addEdge('researcher',    'decisionMaker');
  graph.addEdge('decisionMaker', END);
  return graph.compile();
}

// ── Main export ───────────────────────────────────────────────────────────────
export async function runInvestmentAgent(companyName, onStep) {
  const app = buildGraph();

  const nodeLabels = {
    dataFetcher:   '📡 Fetching real-time market data (Yahoo Finance + Alpha Vantage)...',
    researcher:    '🔍 Researching company (profile + financials + risks)...',
    decisionMaker: '🧠 Scoring 5 dimensions & making investment decision...',
  };

  let finalState = {};

  const stream = await app.stream({ companyName }, { streamMode: 'updates' });

  for await (const chunk of stream) {
    const nodeName = Object.keys(chunk)[0];
    if (onStep && nodeLabels[nodeName]) {
      onStep({ node: nodeName, label: nodeLabels[nodeName], status: 'done' });
    }
    finalState = { ...finalState, ...chunk[nodeName] };
  }

  return {
    company:        companyName,
    recommendation: finalState.recommendation  ?? 'PASS',
    confidenceScore:finalState.confidenceScore ?? 50,
    scores:         finalState.scores          ?? {},
    decision:       finalState.decision        ?? '',
    research:       finalState.research        ?? '',
    bullCase:       finalState.bullCase        ?? '',
    bearCase:       finalState.bearCase        ?? '',
    marketData:     finalState.marketData      ?? null,
  };
}
