// ─────────────────────────────────────────────────────────────────────────────
//  dataFetcher.js  —  Real-time market data via Finnhub
//
//  Finnhub advantages over Yahoo Finance:
//    ✅  Works from any server (no IP blocking)
//    ✅  60 requests/minute on free tier
//    ✅  Real-time price data
//    ✅  Official REST API with a free key
//
//  Endpoints used:
//    1. /search          → resolve company name to ticker symbol
//    2. /quote           → live price, change%, high, low
//    3. /stock/profile2  → company name, exchange, industry, market cap
//    4. /stock/metric    → PE, PEG, beta, margins, ROE, 52-week range, EPS
// ─────────────────────────────────────────────────────────────────────────────

const FINNHUB_BASE = 'https://finnhub.io/api/v1';

function getKey() {
  return process.env.FINNHUB_API_KEY;
}

// ── Helper: format large numbers nicely ──────────────────────────────────────
function formatNumber(n) {
  if (n === null || n === undefined || isNaN(Number(n))) return 'N/A';
  const num = Number(n);
  if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
  if (num >= 1e9)  return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6)  return `$${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3)  return `$${(num / 1e3).toFixed(2)}K`;
  return `$${num.toFixed(2)}`;
}

// ── Step 1: Resolve company name → ticker symbol ─────────────────────────────
async function findTicker(companyName) {
  const key = getKey();
  try {
    const res  = await fetch(`${FINNHUB_BASE}/search?q=${encodeURIComponent(companyName)}&token=${key}`);
    const data = await res.json();

    // Prefer US common stocks with no dot in symbol (avoids ADRs, foreign listings)
    const match = data.result?.find(r => r.type === 'Common Stock' && !r.symbol.includes('.'))
                ?? data.result?.[0]; // fallback to first result

    if (match?.symbol) {
      console.log(`✅ Found ticker: ${match.symbol} for "${companyName}"`);
      return match.symbol;
    }
    return null;
  } catch (err) {
    console.warn(`⚠️  Finnhub search failed for "${companyName}": ${err.message}`);
    return null;
  }
}

// ── Step 2: Live real-time quote ──────────────────────────────────────────────
async function getQuote(symbol) {
  const key = getKey();
  try {
    const res = await fetch(`${FINNHUB_BASE}/quote?symbol=${symbol}&token=${key}`);
    const d   = await res.json();
    if (!d.c) return null; // c = current price
    return {
      price:         d.c,
      change:        d.d?.toFixed(2),       // absolute change
      changePercent: d.dp?.toFixed(2),      // % change
      high:          d.h,                   // today's high
      low:           d.l,                   // today's low
      prevClose:     d.pc,                  // previous close
    };
  } catch (err) {
    console.warn(`⚠️  Finnhub quote failed for ${symbol}: ${err.message}`);
    return null;
  }
}

// ── Step 3: Company profile ───────────────────────────────────────────────────
async function getProfile(symbol) {
  const key = getKey();
  try {
    const res = await fetch(`${FINNHUB_BASE}/stock/profile2?symbol=${symbol}&token=${key}`);
    const d   = await res.json();
    if (!d.name) return null;
    return {
      name:     d.name,
      exchange: d.exchange,
      industry: d.finnhubIndustry,
      // Finnhub returns market cap in millions — convert to raw dollars
      marketCap: d.marketCapitalization ? d.marketCapitalization * 1e6 : null,
      weburl:   d.weburl,
    };
  } catch (err) {
    console.warn(`⚠️  Finnhub profile failed for ${symbol}: ${err.message}`);
    return null;
  }
}

// ── Step 4: Financial metrics (PE, margins, ROE, beta, 52-wk range, etc.) ────
async function getMetrics(symbol) {
  const key = getKey();
  try {
    const res = await fetch(`${FINNHUB_BASE}/stock/metric?symbol=${symbol}&metric=all&token=${key}`);
    const d   = await res.json();
    const m   = d.metric;
    if (!m) return null;
    return {
      peRatio:          m['peBasicExclExtraTTM'],
      pegRatio:         m['pegRatio'],
      priceToBook:      m['pbAnnual'],
      beta:             m['beta'],
      week52High:       m['52WeekHigh'],
      week52Low:        m['52WeekLow'],
      profitMargin:     m['netProfitMarginTTM'],   // already in %
      operatingMargin:  m['operatingMarginTTM'],   // already in %
      grossMargin:      m['grossMarginTTM'],        // already in %
      returnOnEquity:   m['roeTTM'],               // already in %
      // Finnhub returns revenue in millions — convert to raw dollars
      revenueTTM:       m['revenueTTM']       ? m['revenueTTM']       * 1e6 : null,
      grossProfitTTM:   m['grossProfitTTM']   ? m['grossProfitTTM']   * 1e6 : null,
      eps:              m['epsNormalizedAnnual'],
      dividendYield:    m['dividendYieldIndicatedAnnual'],  // in %
      revenueGrowth3Y:  m['revenue3YGrowthPerShareAnnual'],
      revenueGrowth5Y:  m['revenue5YGrowthPerShareAnnual'],
    };
  } catch (err) {
    console.warn(`⚠️  Finnhub metrics failed for ${symbol}: ${err.message}`);
    return null;
  }
}

// ── Main: orchestrate all fetches ─────────────────────────────────────────────
export async function fetchMarketData(companyName) {
  const key = getKey();
  if (!key || key === 'your_finnhub_api_key_here') {
    return { available: false, error: 'FINNHUB_API_KEY not set in environment.' };
  }

  const ticker = await findTicker(companyName);
  if (!ticker) {
    return {
      available: false,
      error: `Could not find a ticker symbol for "${companyName}". The LLM will use its training knowledge.`,
    };
  }

  // All three fetches run in parallel for speed
  const [quote, profile, metrics] = await Promise.all([
    getQuote(ticker),
    getProfile(ticker),
    getMetrics(ticker),
  ]);

  return {
    available: true,
    ticker,
    fetchedAt: new Date().toUTCString(),
    quote,
    profile,
    metrics,
  };
}

// ── Format market data as a text block for LLM prompts ───────────────────────
export function formatMarketDataForPrompt(marketData) {
  if (!marketData?.available) {
    return `⚠️  Real-time market data not available: ${marketData?.error ?? 'Unknown reason'}.\nFall back to your training knowledge, but acknowledge data may be outdated.`;
  }

  const { ticker, fetchedAt, quote, profile, metrics } = marketData;
  const lines = [
    `📊 LIVE MARKET DATA — ${ticker} (fetched: ${fetchedAt})`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
  ];

  // ── Company Info ───────────────────────────────────────────────────────────
  if (profile) {
    if (profile.name)     lines.push(`Company         : ${profile.name}`);
    if (profile.industry) lines.push(`Industry        : ${profile.industry}`);
    if (profile.exchange) lines.push(`Exchange        : ${profile.exchange}`);
    if (profile.marketCap) lines.push(`Market Cap      : ${formatNumber(profile.marketCap)}`);
  }

  // ── Live Price ─────────────────────────────────────────────────────────────
  if (quote) {
    const changeStr = quote.changePercent !== null && quote.changePercent !== undefined
      ? ` (${Number(quote.changePercent) >= 0 ? '+' : ''}${quote.changePercent}% today)`
      : '';
    lines.push(`Current Price   : ${formatNumber(quote.price)}${changeStr}`);
    lines.push(`Today High/Low  : ${formatNumber(quote.high)} / ${formatNumber(quote.low)}`);
    lines.push(`Prev Close      : ${formatNumber(quote.prevClose)}`);
  }

  // ── Valuation & Risk ───────────────────────────────────────────────────────
  if (metrics) {
    if (metrics.week52High || metrics.week52Low)
      lines.push(`52-Week Range   : ${formatNumber(metrics.week52Low)} – ${formatNumber(metrics.week52High)}`);
    if (metrics.peRatio)     lines.push(`P/E Ratio (TTM) : ${Number(metrics.peRatio).toFixed(1)}`);
    if (metrics.pegRatio)    lines.push(`PEG Ratio       : ${Number(metrics.pegRatio).toFixed(2)}`);
    if (metrics.priceToBook) lines.push(`Price/Book      : ${Number(metrics.priceToBook).toFixed(2)}`);
    if (metrics.eps)         lines.push(`EPS (Annual)    : ${formatNumber(metrics.eps)}`);
    if (metrics.beta)        lines.push(`Beta            : ${Number(metrics.beta).toFixed(2)} (market volatility)`);
    if (metrics.dividendYield) lines.push(`Dividend Yield  : ${Number(metrics.dividendYield).toFixed(2)}%`);

    lines.push(`\n── Fundamentals ──`);
    if (metrics.revenueTTM)      lines.push(`Revenue (TTM)   : ${formatNumber(metrics.revenueTTM)}`);
    if (metrics.grossProfitTTM)  lines.push(`Gross Profit TTM: ${formatNumber(metrics.grossProfitTTM)}`);
    if (metrics.profitMargin)    lines.push(`Profit Margin   : ${Number(metrics.profitMargin).toFixed(1)}%`);
    if (metrics.operatingMargin) lines.push(`Operating Margin: ${Number(metrics.operatingMargin).toFixed(1)}%`);
    if (metrics.grossMargin)     lines.push(`Gross Margin    : ${Number(metrics.grossMargin).toFixed(1)}%`);
    if (metrics.returnOnEquity)  lines.push(`Return on Equity: ${Number(metrics.returnOnEquity).toFixed(1)}%`);
    if (metrics.revenueGrowth3Y) lines.push(`Revenue Growth 3Y: ${Number(metrics.revenueGrowth3Y).toFixed(1)}%`);
    if (metrics.revenueGrowth5Y) lines.push(`Revenue Growth 5Y: ${Number(metrics.revenueGrowth5Y).toFixed(1)}%`);
  }

  lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  return lines.join('\n');
}
