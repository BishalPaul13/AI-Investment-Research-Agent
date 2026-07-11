// ─────────────────────────────────────────────────────────────────────────────
//  dataFetcher.js  —  Real-time market data fetcher
//
//  Uses two sources:
//    1. yahoo-finance2  (no API key needed) → live price, P/E, market cap, etc.
//    2. Alpha Vantage   (free API key)      → revenue trend, profit margin, ROE
// ─────────────────────────────────────────────────────────────────────────────

import YahooFinanceClass from 'yahoo-finance2';

const yahooFinance = new YahooFinanceClass();


const AV_BASE = 'https://www.alphavantage.co/query';

// ── Helper: format large numbers nicely ──────────────────────────────────────
function formatNumber(n) {
  if (n === null || n === undefined || n === 'None' || isNaN(Number(n))) return 'N/A';
  const num = typeof n === 'string' ? parseFloat(n) : n;
  if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
  if (num >= 1e9)  return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6)  return `$${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3)  return `$${(num / 1e3).toFixed(2)}K`;
  return `$${num.toFixed(2)}`;
}

// ── Step 1: Find ticker symbol via Yahoo Finance search ──────────────────────
async function findTicker(companyName) {
  try {
    const results = await yahooFinance.search(companyName, {}, { validateResult: false });
    const equity = results.quotes?.find(q => q.quoteType === 'EQUITY');
    if (equity?.symbol) {
      console.log(`✅ Found ticker: ${equity.symbol} for "${companyName}"`);
      return equity.symbol;
    }
    return null;
  } catch (err) {
    console.warn(`⚠️  Yahoo ticker search failed for "${companyName}": ${err.message}`);
    return null;
  }
}

// ── Step 2: Live quote from Yahoo Finance ────────────────────────────────────
async function getYahooQuote(symbol) {
  try {
    const quote = await yahooFinance.quote(symbol, {}, { validateResult: false });
    return {
      price:             quote.regularMarketPrice,
      changePercent:     quote.regularMarketChangePercent?.toFixed(2),
      marketCap:         quote.marketCap,
      peRatio:           quote.trailingPE,
      eps:               quote.epsTrailingTwelveMonths,
      week52High:        quote.fiftyTwoWeekHigh,
      week52Low:         quote.fiftyTwoWeekLow,
      analystTarget:     quote.targetMeanPrice,
      beta:              quote.beta,
      dividendYield:     quote.dividendYield,
      currency:          quote.currency ?? 'USD',
      exchange:          quote.fullExchangeName,
      shortName:         quote.shortName,
    };
  } catch (err) {
    console.warn(`⚠️  Yahoo quote failed for ${symbol}: ${err.message}`);
    return null;
  }
}

// ── Step 3: Company overview from Alpha Vantage ──────────────────────────────
async function getAlphaVantageOverview(symbol) {
  const key = process.env.ALPHA_VANTAGE_API_KEY;
  if (!key || key === 'your_alpha_vantage_api_key_here') {
    console.warn('⚠️  ALPHA_VANTAGE_API_KEY not set — skipping fundamentals.');
    return null;
  }
  try {
    const url = `${AV_BASE}?function=OVERVIEW&symbol=${symbol}&apikey=${key}`;
    const res  = await fetch(url);
    const data = await res.json();

    // Alpha Vantage returns a Note field when rate-limited, or Error Message
    if (data.Note || data['Error Message'] || !data.Symbol) {
      console.warn(`⚠️  Alpha Vantage OVERVIEW issue:`, data.Note || data['Error Message'] || 'no symbol returned');
      return null;
    }

    return {
      sector:             data.Sector,
      industry:           data.Industry,
      revenueTTM:         data.RevenueTTM,
      grossProfitTTM:     data.GrossProfitTTM,
      profitMargin:       data.ProfitMargin,
      operatingMargin:    data.OperatingMarginTTM,
      returnOnEquity:     data.ReturnOnEquityTTM,
      eps:                data.EPS,
      peRatio:            data.PERatio,
      pegRatio:           data.PEGRatio,
      priceToBook:        data.PriceToBookRatio,
      analystTarget:      data.AnalystTargetPrice,
      dividendPerShare:   data.DividendPerShare,
    };
  } catch (err) {
    console.warn(`⚠️  Alpha Vantage overview failed for ${symbol}: ${err.message}`);
    return null;
  }
}

// ── Step 4: Quarterly income statement from Alpha Vantage ────────────────────
async function getQuarterlyRevenue(symbol) {
  const key = process.env.ALPHA_VANTAGE_API_KEY;
  if (!key || key === 'your_alpha_vantage_api_key_here') return null;
  try {
    const url  = `${AV_BASE}?function=INCOME_STATEMENT&symbol=${symbol}&apikey=${key}`;
    const res  = await fetch(url);
    const data = await res.json();

    if (data.Note || data['Error Message'] || !data.quarterlyReports?.length) return null;

    // Last 4 quarters (most recent first)
    return data.quarterlyReports.slice(0, 4).map(q => ({
      date:      q.fiscalDateEnding,
      revenue:   parseFloat(q.totalRevenue)  || 0,
      netIncome: parseFloat(q.netIncome)     || 0,
      grossProfit: parseFloat(q.grossProfit) || 0,
    }));
  } catch (err) {
    console.warn(`⚠️  Alpha Vantage income statement failed for ${symbol}: ${err.message}`);
    return null;
  }
}

// ── Main: orchestrate all fetches in parallel ────────────────────────────────
export async function fetchMarketData(companyName) {
  const ticker = await findTicker(companyName);
  if (!ticker) {
    return { available: false, error: `Could not find a ticker symbol for "${companyName}". The LLM will use its training knowledge.` };
  }

  // Fetch Yahoo quote + Alpha Vantage in parallel for speed
  const [yahoo, overview, quarterlyRevenue] = await Promise.all([
    getYahooQuote(ticker),
    getAlphaVantageOverview(ticker),
    getQuarterlyRevenue(ticker),
  ]);

  return {
    available: true,
    ticker,
    fetchedAt: new Date().toUTCString(),
    yahoo,
    overview,
    quarterlyRevenue,
  };
}

// ── Format market data as a readable text block for LLM prompts ──────────────
export function formatMarketDataForPrompt(marketData) {
  if (!marketData?.available) {
    return `⚠️  Real-time market data not available: ${marketData?.error ?? 'Unknown reason'}.\nFall back to your training knowledge, but acknowledge data may be outdated.`;
  }

  const { ticker, fetchedAt, yahoo, overview, quarterlyRevenue } = marketData;
  const lines = [
    `📊 LIVE MARKET DATA — ${ticker} (fetched: ${fetchedAt})`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
  ];

  // ── Price & Valuation ──────────────────────────────────────────────────────
  if (yahoo) {
    const change = yahoo.changePercent;
    const changeStr = change !== null && change !== undefined
      ? ` (${Number(change) >= 0 ? '+' : ''}${change}% today)`
      : '';
    lines.push(`Current Price   : ${formatNumber(yahoo.price)} ${yahoo.currency}${changeStr}`);
    lines.push(`Market Cap      : ${formatNumber(yahoo.marketCap)}`);
    lines.push(`P/E Ratio (TTM) : ${yahoo.peRatio?.toFixed(1) ?? 'N/A'}`);
    lines.push(`EPS (TTM)       : ${formatNumber(yahoo.eps)}`);
    lines.push(`52-Week Range   : ${formatNumber(yahoo.week52Low)} – ${formatNumber(yahoo.week52High)}`);
    if (yahoo.analystTarget) lines.push(`Analyst Target  : ${formatNumber(yahoo.analystTarget)}`);
    if (yahoo.beta !== null && yahoo.beta !== undefined) lines.push(`Beta            : ${yahoo.beta?.toFixed(2)} (market volatility)`);
    if (yahoo.dividendYield) lines.push(`Dividend Yield  : ${(yahoo.dividendYield * 100).toFixed(2)}%`);
  }

  // ── Fundamentals (Alpha Vantage) ───────────────────────────────────────────
  if (overview) {
    lines.push(`\n── Fundamentals ──`);
    if (overview.sector)   lines.push(`Sector / Industry: ${overview.sector} / ${overview.industry}`);
    lines.push(`Revenue (TTM)    : ${formatNumber(parseInt(overview.revenueTTM))}`);
    lines.push(`Gross Profit TTM : ${formatNumber(parseInt(overview.grossProfitTTM))}`);
    if (overview.profitMargin)   lines.push(`Profit Margin    : ${(parseFloat(overview.profitMargin) * 100).toFixed(1)}%`);
    if (overview.operatingMargin) lines.push(`Operating Margin : ${(parseFloat(overview.operatingMargin) * 100).toFixed(1)}%`);
    if (overview.returnOnEquity) lines.push(`Return on Equity : ${(parseFloat(overview.returnOnEquity) * 100).toFixed(1)}%`);
    if (overview.peRatio)   lines.push(`P/E Ratio (AV)   : ${overview.peRatio}`);
    if (overview.pegRatio)  lines.push(`PEG Ratio        : ${overview.pegRatio}`);
    if (overview.priceToBook) lines.push(`Price/Book       : ${overview.priceToBook}`);
    if (overview.analystTarget) lines.push(`Analyst Target (AV): $${overview.analystTarget}`);
  }

  // ── Quarterly Revenue Trend ────────────────────────────────────────────────
  if (quarterlyRevenue?.length) {
    lines.push(`\n── Quarterly Revenue Trend (most recent first) ──`);
    quarterlyRevenue.forEach(q => {
      const revenueStr  = formatNumber(q.revenue);
      const incomeStr   = formatNumber(q.netIncome);
      const incomeLabel = q.netIncome >= 0 ? 'Net Income' : 'Net Loss';
      lines.push(`  ${q.date}: Revenue ${revenueStr} | ${incomeLabel} ${incomeStr}`);
    });

    // Detect revenue trend (compare Q1 vs Q4)
    if (quarterlyRevenue.length >= 2) {
      const newest = quarterlyRevenue[0].revenue;
      const oldest = quarterlyRevenue[quarterlyRevenue.length - 1].revenue;
      const growthPct = oldest > 0 ? (((newest - oldest) / oldest) * 100).toFixed(1) : null;
      if (growthPct !== null) {
        const dir = growthPct >= 0 ? '📈' : '📉';
        lines.push(`  ${dir} Revenue change over last ${quarterlyRevenue.length} quarters: ${growthPct >= 0 ? '+' : ''}${growthPct}%`);
      }
    }
  }

  lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  return lines.join('\n');
}
