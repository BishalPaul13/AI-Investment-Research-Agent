# AI Investment Research Agent 📈🤖

## Overview
The Investment Research Agent is an AI-powered full-stack web application that autonomously evaluates publicly traded companies and provides an actionable **Invest** or **Pass** recommendation. 

Instead of relying purely on an LLM's outdated training data, the agent dynamically fetches **real-time financial data** and processes it through a multi-step reasoning pipeline. It scores companies out of 100 based on a strict 5-dimension model: Revenue Growth, Profitability, Competitive Moat, Valuation, and Risk Profile.

---

## How to run it

### Prerequisites
- Node.js (v18+)
- A free [Groq API Key](https://console.groq.com/keys) (for the LLM)
- A free [Finnhub API Key](https://finnhub.io/) (for live market data)

### 1. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file in the `backend` directory:
```env
PORT=5000
GROQ_API_KEY=your_groq_key_here
FINNHUB_API_KEY=your_finnhub_key_here
```
Start the backend server:
```bash
npm run dev
```

### 2. Frontend Setup
Open a new terminal window:
```bash
cd frontend
npm install
```
Start the Vite development server:
```bash
npm run dev
```
Navigate to `http://localhost:5173` in your browser.

---

## How it works

The architecture is built on a **React frontend**, an **Express Node.js backend**, and **LangGraph** orchestrating a Llama-3.3-70B model via Groq.

### The Agent Workflow (LangGraph)
When a user searches for a company, the workflow executes sequentially across 3 nodes:
1. **`dataFetcher` Node**: Reaches out to the Finnhub API to resolve the ticker and pull real-time data (live price, P/E ratio, 52-week range, revenue TTM, margins, etc.).
2. **`researcher` Node**: The LLM ingests the structured live data to write a comprehensive qualitative and quantitative research report.
3. **`decisionMaker` Node**: The LLM rigorously scores the company across 5 dimensions (0-20 each) and generates a structured JSON output with the bull case, bear case, and investment thesis.

### Real-Time UI Streaming
Because the LangGraph pipeline takes time, the Express server uses **Server-Sent Events (SSE)**. As each LangGraph node finishes, the backend pushes an event to the React frontend, which updates the UI progress tracker dynamically without requiring the client to poll.

---

## Key decisions & trade-offs

1. **Finnhub API vs Yahoo Finance (Scraping)**
   * *Initial Approach:* I started with `yahoo-finance2` for data fetching. 
   * *Trade-off / Pivot:* Scraping Yahoo Finance worked locally, but data-center IPs (like Render) are heavily blocked by Yahoo. I pivoted to Finnhub's official REST API, which guarantees server-side stability, provides real-time pricing, and offers a generous 60 req/min free tier.
2. **SSE vs WebSockets**
   * *Decision:* I chose Server-Sent Events over WebSockets.
   * *Why:* The communication for this app is entirely unidirectional after the initial POST request (Server → Client progress updates). WebSockets would have been overkill and introduced unnecessary state-management complexity.
3. **Code-Computed Scores vs LLM Arithmetic**
   * *Decision:* The final `confidenceScore` and `INVEST`/`PASS` threshold are computed in JavaScript, not by the LLM.
   * *Why:* During testing, I noticed the LLM was bad at basic arithmetic (e.g., scoring 12+13+14+10+12 but claiming the total was 51 and giving a `PASS`). I decoupled the math from the LLM, having the LLM output the 5 granular scores, and letting the code derive the final verdict to ensure 100% mathematical accuracy.

---

## Example runs

Here is how the agent typically evaluates specific companies based on live data:

* **NVIDIA (NVDA)** 
  * **Score:** ~72 (`INVEST`)
  * **Reasoning:** Scores maximum points for Revenue Growth and Competitive Moat due to dominant AI chip market share and 3x YoY revenue. It gets heavily penalized on Valuation due to its ~45x P/E ratio, dragging the score down from a perfect 100.
* **Apple (AAPL)**
  * **Score:** ~61 (`INVEST`)
  * **Reasoning:** A solid, defensible moat with excellent profitability margins. However, revenue growth is relatively stagnant/slow, so it doesn't score in the "Great" (75+) category.
* **Tesla (TSLA)**
  * **Score:** ~45 (`PASS`)
  * **Reasoning:** Penalized heavily on valuation (extremely high P/E relative to automakers), volatile Beta (high risk profile), and compressed profit margins from recent price cuts.
* **Bed Bath & Beyond (BBBYQ)**
  * **Score:** ~28 (`PASS`)
  * **Reasoning:** Fails instantly due to bankruptcy, zero/negative margins, and existential risk profile. 

---

## What I would improve with more time

1. **Sector-Adjusted Valuation:** Currently, the prompt judges P/E ratios uniformly. A P/E of 40 is normal in high-growth software, but catastrophic in utilities. I would add an intermediate node to fetch industry benchmarks and pass them to the `decisionMaker` so it can grade valuation *relative to the sector*.
2. **News Sentiment Integration:** Add a node that scrapes recent headlines or earnings call transcripts to factor short-term sentiment into the `Risk Profile` score.
3. **Caching / Database:** Implement PostgreSQL or Redis to cache reports for a few hours. This would save API limits and make popular searches load instantly for subsequent users.