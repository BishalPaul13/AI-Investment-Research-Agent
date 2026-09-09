import dotenv from 'dotenv';
import { ChatGroq } from '@langchain/groq';
import { StateGraph, END } from '@langchain/langgraph';
import { HumanMessage } from '@langchain/core/messages';
import { fetchMarketData, formatMarketDataForPrompt } from './dataFetcher.js';

dotenv.config();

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
    model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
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

Score this company on EACH of these 5 dimensions using the REAL numbers above. Be STRICT and realistic.
Use ANY integer from 0 to 20 — do NOT round to multiples of 5. Scores like 7, 13, 17 are expected:

1. revenueGrowth (0-20): Based on the actual revenue trend from the live data.
   0-4: Revenue declining | 5-9: Flat or slow growth (<5% annually)
   10-13: Moderate growth (5-15%) | 14-17: Solid growth (15-30%) | 18-20: Exceptional (30%+)

2. profitability (0-20): Based on profit margin, operating margin, and ROE from the live data.
   0-4: Burning cash | 5-9: Near breakeven or margins <5%
   10-13: Modest margins (5-15%) | 14-17: Healthy margins (15-30%) | 18-20: Exceptional (30%+)

3. competitiveMoat (0-20): How defensible is the business?
   0-4: Pure commodity | 5-9: Weak differentiation
   10-13: Some brand/cost advantages | 14-17: Strong moat, market leader | 18-20: Dominant/unassailable

4. valuation (0-20): Based on P/E, PEG, Price/Book relative to industry norms.
   0-4: Massively overvalued (P/E 60x+ unjustified) | 5-9: Expensive (P/E 30-60x)
   10-13: Fairly valued | 14-17: Attractive (below peers) | 18-20: Significantly undervalued

5. riskProfile (0-20): Based on Beta, 52-week volatility, and key risks from the research.
   0-4: Existential risks (bankruptcy/liquidity) | 5-9: High risk (beta >1.5, major headwinds)
   10-13: Moderate risk (average beta) | 14-17: Below-average risk | 18-20: Low risk (beta <0.7)

Calibration guidance (total score):
- Struggling company: 20-40
- Average company: 40-55
- Good company: 55-70
- Great company: 70-82
- Exceptional rare case: 82-95
- Almost nothing deserves 90+

Respond ONLY in this exact JSON (no markdown, no extra text):
{
  "scores": {
    "revenueGrowth":   <0-20>,
    "profitability":   <0-20>,
    "competitiveMoat": <0-20>,
    "valuation":       <0-20>,
    "riskProfile":     <0-20>
  },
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

  // Derive recommendation from the code-computed score, NOT the LLM's own arithmetic
  // (LLMs frequently miscalculate sums, causing PASS at 62 or INVEST at 48)
  const recommendation = confidenceScore >= 55 ? 'INVEST' : 'PASS';

  return {
    recommendation,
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
  // Build the graph
  const app = buildGraph();

  // Labels shown in the UI
  const nodeLabels = {
    dataFetcher: "📡 Fetching real-time market data...",
    researcher: "🔍 Researching company...",
    decisionMaker: "🧠 Making investment decision...",
  };

  // Stores everything produced by the graph
  let finalState = {};

  // Start the graph
  const stream = await app.stream(
    { companyName },
    { streamMode: "updates" }
  );

  // Process each node's output
  for await (const chunk of stream) {

    // Example chunk:
    // {
    //   researcher: {
    //     research: "...",
    //     bullCase: "...",
    //   }
    // }

    // Get the node name (e.g. "researcher")
    const nodeName = Object.keys(chunk)[0];

    // Get the data produced by that node
    const nodeData = chunk[nodeName];

    // Notify the UI (if a callback was provided)
    if (onStep) {
      onStep({
        node: nodeName,
        label: nodeLabels[nodeName],
        status: "done",
      });
    }

    // Merge this node's output into the final state
    finalState = {
      ...finalState,
      ...nodeData,
    };
  }

  // Return the final result
  return {
    company: companyName,
    recommendation: finalState.recommendation || "PASS",
    confidenceScore: finalState.confidenceScore || 50,
    scores: finalState.scores || {},
    decision: finalState.decision || "",
    research: finalState.research || "",
    bullCase: finalState.bullCase || "",
    bearCase: finalState.bearCase || "",
    marketData: finalState.marketData || null,
  };
}