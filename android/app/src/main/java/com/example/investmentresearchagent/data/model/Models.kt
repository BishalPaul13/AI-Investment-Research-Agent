package com.example.investmentresearchagent.data.model

import com.google.gson.Gson
import com.google.gson.annotations.SerializedName

data class ResearchRequest(
    val companyName: String
)

sealed class ResearchEvent {
    data class Start(val message: String) : ResearchEvent()
    data class Step(val message: String, val node: String = "") : ResearchEvent()
    data class Done(val result: String) : ResearchEvent()
    data class Error(val error: String) : ResearchEvent()
}

data class ResearchReport(
    val company: String? = null,
    val recommendation: String? = null,
    val confidenceScore: Int = 0,
    val scores: ScoreBreakdown? = null,
    val decision: String? = null,
    val research: String? = null,
    val bullCase: String? = null,
    val bearCase: String? = null,
    val marketData: MarketData? = null
) {
    companion object {
        fun fromJson(json: String): ResearchReport? {
            return try {
                Gson().fromJson(json, ResearchReport::class.java)
            } catch (e: Exception) {
                null
            }
        }
    }
}

data class ScoreBreakdown(
    val revenueGrowth: Int = 0,
    val profitability: Int = 0,
    val competitiveMoat: Int = 0,
    val valuation: Int = 0,
    val riskProfile: Int = 0
)

data class MarketData(
    val available: Boolean = false,
    val ticker: String? = null,
    val fetchedAt: String? = null,
    val quote: QuoteData? = null,
    val profile: ProfileData? = null,
    val metrics: MetricsData? = null
)

data class QuoteData(
    val price: Double? = null,
    val change: String? = null,
    val changePercent: String? = null,
    val high: Double? = null,
    val low: Double? = null,
    val prevClose: Double? = null
)

data class ProfileData(
    val name: String? = null,
    val exchange: String? = null,
    val industry: String? = null,
    val marketCap: Double? = null,
    val weburl: String? = null
)

data class MetricsData(
    val peRatio: Double? = null,
    val pegRatio: Double? = null,
    val priceToBook: Double? = null,
    val eps: Double? = null,
    val beta: Double? = null,
    val dividendYield: Double? = null,
    val revenueTTM: Double? = null,
    val grossProfitTTM: Double? = null,
    val profitMargin: Double? = null,
    val operatingMargin: Double? = null,
    val grossMargin: Double? = null,
    val returnOnEquity: Double? = null,
    val revenueGrowth3Y: Double? = null,
    val revenueGrowth5Y: Double? = null,
    val week52High: Double? = null,
    val week52Low: Double? = null
)

