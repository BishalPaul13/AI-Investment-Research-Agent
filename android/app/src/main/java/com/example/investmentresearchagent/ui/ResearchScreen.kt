package com.example.investmentresearchagent.ui

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.investmentresearchagent.data.model.*

@Composable
fun ResearchScreen(viewModel: ResearchViewModel = viewModel()) {
    val uiState by viewModel.uiState.collectAsState()

    val bgGradient = Brush.verticalGradient(
        colors = listOf(
            Color(0xFF090D16),
            Color(0xFF0F172A),
            Color(0xFF131D31)
        )
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(bgGradient)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding(),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            AnimatedContent(
                targetState = uiState,
                transitionSpec = {
                    fadeIn(animationSpec = tween(400)) togetherWith fadeOut(animationSpec = tween(400))
                },
                label = "MainScreenTransition"
            ) { state ->
                when (state) {
                    is UiState.Idle -> IdleView(onSearch = { viewModel.startResearch(it) })
                    is UiState.Loading -> PipelineLoadingView(state.completedSteps, state.currentStep)
                    is UiState.Success -> ModernResultView(state.report, state.rawJson, onReset = { viewModel.reset() })
                    is UiState.Error -> ModernErrorView(state.error, onRetry = { viewModel.reset() })
                }
            }
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. IDLE / SEARCH VIEW
// ─────────────────────────────────────────────────────────────────────────────
@Composable
fun IdleView(onSearch: (String) -> Unit) {
    var query by remember { mutableStateOf("") }
    val keyboardController = LocalSoftwareKeyboardController.current

    val popularStocks = listOf("Apple", "Tesla", "Nvidia", "Microsoft", "Amazon", "Alphabet")

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 24.dp)
            .verticalScroll(rememberScrollState()),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        // App Icon / Logo Glow
        Box(
            modifier = Modifier
                .size(72.dp)
                .clip(RoundedCornerShape(22.dp))
                .background(
                    Brush.linearGradient(
                        colors = listOf(Color(0xFF0284C7), Color(0xFF38BDF8))
                    )
                )
                .shadow(16.dp, RoundedCornerShape(22.dp), spotColor = Color(0xFF38BDF8)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = Icons.Default.Search,
                contentDescription = "Logo",
                tint = Color.White,
                modifier = Modifier.size(36.dp)
            )
        }

        Spacer(modifier = Modifier.height(20.dp))

        Text(
            text = "InvestIQ",
            fontSize = 34.sp,
            fontWeight = FontWeight.ExtraBold,
            color = Color.White,
            letterSpacing = 1.sp
        )

        Text(
            text = "AI Multi-Agent Equity Research & Valuation",
            fontSize = 14.sp,
            color = Color(0xFF94A3B8),
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(top = 6.dp, bottom = 32.dp)
        )

        // Search Box Card
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = Color(0xFF1E293B).copy(alpha = 0.8f),
            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = {
                        Text(
                            "Enter company or ticker (e.g. Apple)",
                            color = Color(0xFF64748B),
                            fontSize = 14.sp
                        )
                    },
                    leadingIcon = {
                        Icon(
                            Icons.Default.Search,
                            contentDescription = "Search",
                            tint = Color(0xFF38BDF8)
                        )
                    },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Color(0xFF38BDF8),
                        unfocusedBorderColor = Color(0xFF334155),
                        focusedTextColor = Color.White,
                        unfocusedTextColor = Color.White,
                        cursorColor = Color(0xFF38BDF8),
                        focusedContainerColor = Color(0xFF0F172A),
                        unfocusedContainerColor = Color(0xFF0F172A)
                    ),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                    keyboardActions = KeyboardActions(
                        onSearch = {
                            if (query.isNotBlank()) {
                                keyboardController?.hide()
                                onSearch(query.trim())
                            }
                        }
                    )
                )

                Spacer(modifier = Modifier.height(14.dp))

                Button(
                    onClick = {
                        if (query.isNotBlank()) {
                            keyboardController?.hide()
                            onSearch(query.trim())
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF0284C7))
                ) {
                    Text(
                        "Run AI Research Agent",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(28.dp))

        // Quick suggestions
        Text(
            text = "Popular Companies",
            fontSize = 12.sp,
            fontWeight = FontWeight.SemiBold,
            color = Color(0xFF64748B),
            modifier = Modifier.align(Alignment.Start)
        )

        Spacer(modifier = Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            popularStocks.take(3).forEach { stock ->
                SuggestionChip(
                    onClick = { onSearch(stock) },
                    label = { Text(stock, color = Color(0xFFCBD5E1), fontSize = 12.sp) },
                    colors = SuggestionChipDefaults.suggestionChipColors(
                        containerColor = Color(0xFF1E293B)
                    ),
                    border = SuggestionChipDefaults.suggestionChipBorder(
                        borderColor = Color(0xFF334155),
                        enabled = true
                    ),
                    shape = RoundedCornerShape(10.dp)
                )
            }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            popularStocks.drop(3).forEach { stock ->
                SuggestionChip(
                    onClick = { onSearch(stock) },
                    label = { Text(stock, color = Color(0xFFCBD5E1), fontSize = 12.sp) },
                    colors = SuggestionChipDefaults.suggestionChipColors(
                        containerColor = Color(0xFF1E293B)
                    ),
                    border = SuggestionChipDefaults.suggestionChipBorder(
                        borderColor = Color(0xFF334155),
                        enabled = true
                    ),
                    shape = RoundedCornerShape(10.dp)
                )
            }
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. MULTI-AGENT PIPELINE LOADING VIEW
// ─────────────────────────────────────────────────────────────────────────────
@Composable
fun PipelineLoadingView(completedSteps: Set<String>, currentStep: String) {
    val steps = listOf(
        Pair("dataFetcher", "Fetching real-time market data (Finnhub)"),
        Pair("researcher", "Researching company — profile, financials & risks"),
        Pair("decisionMaker", "Scoring 5 dimensions & making investment decision")
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        CircularProgressIndicator(
            color = Color(0xFF38BDF8),
            strokeWidth = 3.dp,
            modifier = Modifier.size(48.dp)
        )

        Spacer(modifier = Modifier.height(32.dp))

        Surface(
            shape = RoundedCornerShape(20.dp),
            color = Color(0xFF1E293B).copy(alpha = 0.85f),
            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                steps.forEachIndexed { index, (nodeKey, label) ->
                    val isDone = completedSteps.contains(nodeKey)
                    val isCurrent = !isDone && currentStep == nodeKey

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(28.dp)
                                    .clip(CircleShape)
                                    .background(
                                        when {
                                            isDone -> Color(0xFF10B981)
                                            isCurrent -> Color(0xFF0284C7)
                                            else -> Color(0xFF334155)
                                        }
                                    ),
                                contentAlignment = Alignment.Center
                            ) {
                                if (isDone) {
                                    Icon(
                                        Icons.Default.Check,
                                        contentDescription = "Done",
                                        tint = Color.White,
                                        modifier = Modifier.size(16.dp)
                                    )
                                } else {
                                    Text(
                                        "${index + 1}",
                                        color = Color.White,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.width(14.dp))

                            Text(
                                text = label,
                                fontSize = 14.sp,
                                fontWeight = if (isCurrent) FontWeight.Bold else FontWeight.Medium,
                                color = if (isDone || isCurrent) Color.White else Color(0xFF64748B)
                            )
                        }

                        // Status Badge
                        Spacer(modifier = Modifier.width(8.dp))
                        when {
                            isDone -> {
                                Surface(
                                    shape = RoundedCornerShape(6.dp),
                                    color = Color(0xFF10B981).copy(alpha = 0.2f),
                                    border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF10B981).copy(alpha = 0.4f))
                                ) {
                                    Text(
                                        text = "Done",
                                        color = Color(0xFF10B981),
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                    )
                                }
                            }
                            isCurrent -> {
                                CircularProgressIndicator(
                                    color = Color(0xFF38BDF8),
                                    strokeWidth = 2.dp,
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                            else -> {
                                Text(
                                    text = "Pending",
                                    color = Color(0xFF475569),
                                    fontSize = 11.sp
                                )
                            }
                        }
                    }

                    if (index < steps.size - 1) {
                        HorizontalDivider(
                            color = Color(0xFF334155).copy(alpha = 0.6f),
                            modifier = Modifier.padding(start = 42.dp)
                        )
                    }
                }
            }
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. MODERN RICH RESULT VIEW
// ─────────────────────────────────────────────────────────────────────────────
@Composable
fun ModernResultView(report: ResearchReport, rawJson: String, onReset: () -> Unit) {
    val scrollState = rememberScrollState()
    var showRawJson by remember { mutableStateOf(false) }

    val recommendation = report.recommendation ?: "PASS"
    val isInvest = recommendation.equals("INVEST", ignoreCase = true) || recommendation.equals("BUY", ignoreCase = true)

    val verdictColor = if (isInvest) Color(0xFF10B981) else Color(0xFFEF4444)
    val verdictBg = if (isInvest) Color(0xFF064E3B).copy(alpha = 0.5f) else Color(0xFF7F1D1D).copy(alpha = 0.5f)
    val verdictBorder = if (isInvest) Color(0xFF10B981).copy(alpha = 0.5f) else Color(0xFFEF4444).copy(alpha = 0.5f)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(scrollState)
            .padding(16.dp)
    ) {
        // Top Bar
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = report.company ?: "Research Report",
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
                report.marketData?.let { m ->
                    if (m.ticker != null) {
                        Text(
                            text = "${m.ticker} • ${m.profile?.exchange ?: "US Market"}",
                            fontSize = 12.sp,
                            color = Color(0xFF94A3B8)
                        )
                    }
                }
            }

            Button(
                onClick = onReset,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E293B)),
                shape = RoundedCornerShape(12.dp),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp)
            ) {
                Icon(Icons.Default.Refresh, contentDescription = "New", tint = Color(0xFF38BDF8), modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("New", color = Color(0xFF38BDF8), fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        // ── HERO VERDICT BANNER ───────────────────────────────────────────────
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = verdictBg,
            border = androidx.compose.foundation.BorderStroke(1.5.dp, verdictBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "AI RECOMMENDATION",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = verdictColor,
                        letterSpacing = 1.sp
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = recommendation.uppercase(),
                        fontSize = 32.sp,
                        fontWeight = FontWeight.Black,
                        color = Color.White
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = if (isInvest) "Strong fundamentals & growth catalysts" else "High valuation or adverse risk-reward",
                        fontSize = 12.sp,
                        color = Color(0xFFE2E8F0)
                    )
                }

                // Score Ring Card
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color(0xFF0F172A).copy(alpha = 0.8f),
                    border = androidx.compose.foundation.BorderStroke(1.dp, verdictColor.copy(alpha = 0.4f))
                ) {
                    Column(
                        modifier = Modifier.padding(horizontal = 18.dp, vertical = 12.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = "${report.confidenceScore}",
                            fontSize = 28.sp,
                            fontWeight = FontWeight.Black,
                            color = verdictColor
                        )
                        Text(
                            text = "Score / 100",
                            fontSize = 10.sp,
                            color = Color(0xFF94A3B8),
                            fontWeight = FontWeight.Medium
                        )
                    }
                }
            }
        }

        // ── LIVE MARKET SNAPSHOT ──────────────────────────────────────────────
        report.marketData?.quote?.let { quote ->
            Spacer(modifier = Modifier.height(16.dp))
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = Color(0xFF1E293B).copy(alpha = 0.8f),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("Real-Time Market Quote", fontSize = 12.sp, color = Color(0xFF94A3B8))
                            Row(verticalAlignment = Alignment.Bottom) {
                                Text(
                                    text = "$${quote.price ?: "N/A"}",
                                    fontSize = 24.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.White
                                )
                                quote.changePercent?.let { cp ->
                                    val isPositive = !cp.startsWith("-")
                                    val pillColor = if (isPositive) Color(0xFF10B981) else Color(0xFFEF4444)
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Surface(
                                        shape = RoundedCornerShape(6.dp),
                                        color = pillColor.copy(alpha = 0.2f),
                                        modifier = Modifier.padding(bottom = 2.dp)
                                    ) {
                                        Text(
                                            text = "${if (isPositive) "+" else ""}$cp%",
                                            color = pillColor,
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                        )
                                    }
                                }
                            }
                        }

                        report.marketData.metrics?.peRatio?.let { pe ->
                            Column(horizontalAlignment = Alignment.End) {
                                Text("P/E Ratio", fontSize = 11.sp, color = Color(0xFF94A3B8))
                                Text(
                                    text = String.format("%.1f", pe),
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color(0xFF38BDF8)
                                )
                            }
                        }
                    }

                    HorizontalDivider(color = Color(0xFF334155), modifier = Modifier.padding(vertical = 12.dp))

                    // 4-stat grid
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        MarketMetricItem("Day High", "$${quote.high ?: "N/A"}")
                        MarketMetricItem("Day Low", "$${quote.low ?: "N/A"}")
                        MarketMetricItem("Industry", report.marketData.profile?.industry ?: "N/A")
                        report.marketData.metrics?.profitMargin?.let {
                            MarketMetricItem("Profit Margin", "${String.format("%.1f", it)}%")
                        } ?: MarketMetricItem("Prev Close", "$${quote.prevClose ?: "N/A"}")
                    }
                }
            }
        }

        // ── 5-PILLAR SCORECARD ────────────────────────────────────────────────
        report.scores?.let { scores ->
            Spacer(modifier = Modifier.height(16.dp))
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = Color(0xFF1E293B).copy(alpha = 0.8f),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "5-Pillar Scorecard (0–20 pts each)",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                    Spacer(modifier = Modifier.height(14.dp))

                    ScoreBarItem("Revenue Growth", scores.revenueGrowth, 20, Color(0xFF38BDF8))
                    ScoreBarItem("Profitability", scores.profitability, 20, Color(0xFF10B981))
                    ScoreBarItem("Competitive Moat", scores.competitiveMoat, 20, Color(0xFFA855F7))
                    ScoreBarItem("Valuation Attractiveness", scores.valuation, 20, Color(0xFFF59E0B))
                    ScoreBarItem("Risk Profile & Stability", scores.riskProfile, 20, Color(0xFF06B6D4))
                }
            }
        }

        // ── BULL VS BEAR CARDS ────────────────────────────────────────────────
        if (!report.bullCase.isNullOrBlank() || !report.bearCase.isNullOrBlank()) {
            Spacer(modifier = Modifier.height(16.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Bull Case
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color(0xFF064E3B).copy(alpha = 0.35f),
                    border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF10B981).copy(alpha = 0.4f)),
                    modifier = Modifier.weight(1f)
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("🟢", fontSize = 12.sp)
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Bull Case", fontWeight = FontWeight.Bold, color = Color(0xFF10B981), fontSize = 13.sp)
                        }
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = report.bullCase ?: "",
                            color = Color(0xFFE2E8F0),
                            fontSize = 12.sp,
                            lineHeight = 17.sp
                        )
                    }
                }

                // Bear Case
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color(0xFF7F1D1D).copy(alpha = 0.35f),
                    border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFFEF4444).copy(alpha = 0.4f)),
                    modifier = Modifier.weight(1f)
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("🔴", fontSize = 12.sp)
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Bear Case", fontWeight = FontWeight.Bold, color = Color(0xFFEF4444), fontSize = 13.sp)
                        }
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = report.bearCase ?: "",
                            color = Color(0xFFE2E8F0),
                            fontSize = 12.sp,
                            lineHeight = 17.sp
                        )
                    }
                }
            }
        }

        // ── CIO DECISION SUMMARY ──────────────────────────────────────────────
        report.decision?.let { dec ->
            Spacer(modifier = Modifier.height(16.dp))
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = Color(0xFF1E293B).copy(alpha = 0.8f),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF38BDF8).copy(alpha = 0.3f)),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Info, contentDescription = null, tint = Color(0xFF38BDF8), modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "CIO Investment Thesis",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF38BDF8)
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = dec,
                        fontSize = 13.sp,
                        color = Color(0xFFE2E8F0),
                        lineHeight = 20.sp
                    )
                }
            }
        }

        // ── FULL RESEARCH REPORT (PARSED & STYLED) ───────────────────────────
        report.research?.let { res ->
            Spacer(modifier = Modifier.height(16.dp))
            DetailedResearchReportView(res)
        }

        // ── RAW JSON INSPECTOR (COLLAPSIBLE) ──────────────────────────────────
        Spacer(modifier = Modifier.height(16.dp))
        Surface(
            shape = RoundedCornerShape(12.dp),
            color = Color(0xFF0F172A),
            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(12.dp)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { showRawJson = !showRawJson },
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (showRawJson) "Hide Raw JSON" else "Developer: Inspect Raw JSON",
                        color = Color(0xFF64748B),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Medium
                    )
                    Icon(
                        imageVector = if (showRawJson) Icons.Default.KeyboardArrowUp else Icons.Default.KeyboardArrowDown,
                        contentDescription = null,
                        tint = Color(0xFF64748B),
                        modifier = Modifier.size(18.dp)
                    )
                }

                if (showRawJson) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = rawJson,
                        color = Color(0xFF94A3B8),
                        fontFamily = FontFamily.Monospace,
                        fontSize = 11.sp
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(24.dp))
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER COMPOSABLES FOR RESULT VIEW
// ─────────────────────────────────────────────────────────────────────────────
@Composable
fun ScoreBarItem(label: String, score: Int, maxScore: Int, barColor: Color) {
    val progress = (score.toFloat() / maxScore.toFloat()).coerceIn(0f, 1f)

    Column(modifier = Modifier.padding(vertical = 5.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(label, fontSize = 12.sp, color = Color(0xFFCBD5E1))
            Text("$score / $maxScore", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = barColor)
        }
        Spacer(modifier = Modifier.height(4.dp))
        LinearProgressIndicator(
            progress = { progress },
            modifier = Modifier
                .fillMaxWidth()
                .height(6.dp)
                .clip(RoundedCornerShape(3.dp)),
            color = barColor,
            trackColor = Color(0xFF334155)
        )
    }
}

@Composable
fun MarketMetricItem(label: String, value: String) {
    Column {
        Text(label, fontSize = 11.sp, color = Color(0xFF64748B))
        Text(value, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = Color(0xFFE2E8F0))
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. MODERN ERROR VIEW
// ─────────────────────────────────────────────────────────────────────────────
@Composable
fun ModernErrorView(error: String, onRetry: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Box(
            modifier = Modifier
                .size(72.dp)
                .clip(RoundedCornerShape(22.dp))
                .background(Color(0xFFEF4444).copy(alpha = 0.2f)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                Icons.Default.Warning,
                contentDescription = "Error",
                tint = Color(0xFFEF4444),
                modifier = Modifier.size(36.dp)
            )
        }

        Spacer(modifier = Modifier.height(20.dp))

        Text(
            text = "Analysis Failed",
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            color = Color.White
        )

        Text(
            text = error,
            fontSize = 13.sp,
            color = Color(0xFF94A3B8),
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(top = 8.dp, bottom = 28.dp)
        )

        Button(
            onClick = onRetry,
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF334155)),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.height(48.dp)
        ) {
            Icon(Icons.Default.Refresh, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
            Spacer(modifier = Modifier.width(8.dp))
            Text("Try Again", color = Color.White, fontWeight = FontWeight.SemiBold)
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. DETAILED RESEARCH REPORT PARSED VIEW
// ─────────────────────────────────────────────────────────────────────────────
data class ParsedResearch(
    val profile: String = "",
    val financialAnalysis: String = "",
    val risks: List<RiskItem> = emptyList(),
    val otherSections: List<Pair<String, String>> = emptyList()
)

data class RiskItem(
    val title: String,
    val severity: String, // HIGH, MEDIUM, LOW
    val description: String
)

fun parseResearchText(raw: String): ParsedResearch {
    var currentSection = ""
    val profileText = StringBuilder()
    val financialText = StringBuilder()
    val riskItems = mutableListOf<RiskItem>()
    val other = mutableListOf<Pair<String, String>>()
    var currentOtherTitle = ""
    val currentOtherContent = StringBuilder()

    val lines = raw.lines()
    for (line in lines) {
        val trimmed = line.trim()
        if (trimmed.startsWith("##") || trimmed.startsWith("#")) {
            val title = trimmed.replace(Regex("^#+\\s*"), "").trim()
            if (currentOtherTitle.isNotEmpty() && currentOtherContent.isNotEmpty()) {
                other.add(Pair(currentOtherTitle, currentOtherContent.toString().trim()))
                currentOtherContent.clear()
            }
            when {
                title.contains("Company Profile", ignoreCase = true) || title.contains("Profile", ignoreCase = true) -> currentSection = "profile"
                title.contains("Financial", ignoreCase = true) -> currentSection = "financial"
                title.contains("Risk", ignoreCase = true) -> currentSection = "risks"
                else -> {
                    currentSection = "other"
                    currentOtherTitle = title
                }
            }
            continue
        }

        when (currentSection) {
            "profile" -> if (trimmed.isNotEmpty()) profileText.append(trimmed).append("\n\n")
            "financial" -> if (trimmed.isNotEmpty()) financialText.append(trimmed).append("\n\n")
            "risks" -> {
                if (trimmed.startsWith("-") || trimmed.startsWith("*") || trimmed.startsWith("•") || trimmed.matches(Regex("^\\d+\\..*"))) {
                    val cleanLine = trimmed.replace(Regex("^[-*•\\d.]+\\s*"), "")
                    val severityRegex = Regex("\\[(HIGH|MEDIUM|LOW)\\]|\\((HIGH|MEDIUM|LOW)\\)", RegexOption.IGNORE_CASE)
                    val match = severityRegex.find(cleanLine)
                    val severity = match?.value?.replace("[", "")?.replace("]", "")?.replace("(", "")?.replace(")", "")?.uppercase() ?: "MEDIUM"

                    val withoutSeverity = cleanLine.replace(severityRegex, "").trim()
                    val parts = withoutSeverity.split(":", limit = 2)
                    if (parts.size >= 2) {
                        riskItems.add(RiskItem(parts[0].trim(), severity, parts[1].trim()))
                    } else {
                        riskItems.add(RiskItem("Risk", severity, withoutSeverity))
                    }
                } else if (trimmed.isNotEmpty()) {
                    riskItems.add(RiskItem("Risk", "MEDIUM", trimmed))
                }
            }
            "other" -> if (trimmed.isNotEmpty()) currentOtherContent.append(trimmed).append("\n\n")
            else -> {
                if (trimmed.isNotEmpty()) profileText.append(trimmed).append("\n\n")
            }
        }
    }

    if (currentOtherTitle.isNotEmpty() && currentOtherContent.isNotEmpty()) {
        other.add(Pair(currentOtherTitle, currentOtherContent.toString().trim()))
    }

    return ParsedResearch(
        profile = profileText.toString().trim().replace("**", ""),
        financialAnalysis = financialText.toString().trim().replace("**", ""),
        risks = riskItems,
        otherSections = other
    )
}

@Composable
fun DetailedResearchReportView(rawResearch: String) {
    val parsed = remember(rawResearch) { parseResearchText(rawResearch) }

    Column(modifier = Modifier.fillMaxWidth()) {
        Text(
            text = "Detailed Equity Analysis",
            fontSize = 16.sp,
            fontWeight = FontWeight.Bold,
            color = Color.White,
            modifier = Modifier.padding(bottom = 12.dp)
        )

        // 1. Company Profile Card
        if (parsed.profile.isNotBlank()) {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFF1E293B).copy(alpha = 0.85f),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 12.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("🏢", fontSize = 15.sp)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Company Profile & Business Model",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF38BDF8)
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = parsed.profile,
                        fontSize = 13.sp,
                        color = Color(0xFFE2E8F0),
                        lineHeight = 21.sp
                    )
                }
            }
        }

        // 2. Financial Analysis Card
        if (parsed.financialAnalysis.isNotBlank()) {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFF1E293B).copy(alpha = 0.85f),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 12.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("📊", fontSize = 15.sp)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Financial & Fundamentals Analysis",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF10B981)
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = parsed.financialAnalysis,
                        fontSize = 13.sp,
                        color = Color(0xFFE2E8F0),
                        lineHeight = 21.sp
                    )
                }
            }
        }

        // 3. Key Risks Card
        if (parsed.risks.isNotEmpty()) {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFF1E293B).copy(alpha = 0.85f),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 12.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("⚠️", fontSize = 15.sp)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Key Investment Risks",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFFF59E0B)
                        )
                    }
                    Spacer(modifier = Modifier.height(12.dp))

                    parsed.risks.forEachIndexed { idx, risk ->
                        val (badgeBg, badgeText) = when (risk.severity) {
                            "HIGH" -> Pair(Color(0xFFEF4444).copy(alpha = 0.2f), Color(0xFFEF4444))
                            "LOW" -> Pair(Color(0xFF38BDF8).copy(alpha = 0.2f), Color(0xFF38BDF8))
                            else -> Pair(Color(0xFFF59E0B).copy(alpha = 0.2f), Color(0xFFF59E0B))
                        }

                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = Color(0xFF0F172A).copy(alpha = 0.7f),
                            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 4.dp)
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = risk.title,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = Color.White,
                                        modifier = Modifier.weight(1f)
                                    )
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Surface(
                                        shape = RoundedCornerShape(6.dp),
                                        color = badgeBg
                                    ) {
                                        Text(
                                            text = risk.severity,
                                            color = badgeText,
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Black,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                        )
                                    }
                                }
                                if (risk.description.isNotBlank()) {
                                    Spacer(modifier = Modifier.height(6.dp))
                                    Text(
                                        text = risk.description,
                                        fontSize = 12.sp,
                                        color = Color(0xFFCBD5E1),
                                        lineHeight = 18.sp
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Fallback for any other custom sections
        parsed.otherSections.forEach { (title, content) ->
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFF1E293B).copy(alpha = 0.85f),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155)),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 12.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = title,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF38BDF8)
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = content,
                        fontSize = 13.sp,
                        color = Color(0xFFE2E8F0),
                        lineHeight = 20.sp
                    )
                }
            }
        }
    }
}


