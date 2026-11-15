package com.example.investmentresearchagent.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.investmentresearchagent.data.model.ResearchEvent
import com.example.investmentresearchagent.data.model.ResearchReport
import com.example.investmentresearchagent.data.network.SseClient
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.launch

sealed class UiState {
    object Idle : UiState()
    data class Loading(
        val completedSteps: Set<String> = emptySet(),
        val currentStep: String = "dataFetcher"
    ) : UiState()
    data class Success(val report: ResearchReport, val rawJson: String) : UiState()
    data class Error(val error: String) : UiState()
}

class ResearchViewModel : ViewModel() {
    private val sseClient = SseClient()
    
    private val _uiState = MutableStateFlow<UiState>(UiState.Idle)
    val uiState: StateFlow<UiState> = _uiState.asStateFlow()

    fun startResearch(companyName: String) {
        if (companyName.isBlank()) {
            _uiState.value = UiState.Error("Company name cannot be empty")
            return
        }
        
        var completed = setOf<String>()
        var current = "dataFetcher"
        _uiState.value = UiState.Loading(completed, current)
        
        viewModelScope.launch {
            sseClient.startResearch(companyName)
                .catch { e ->
                    _uiState.value = UiState.Error(e.message ?: "Unknown Network Error")
                }
                .collect { event ->
                    when (event) {
                        is ResearchEvent.Start -> {
                            completed = emptySet()
                            current = "dataFetcher"
                            _uiState.value = UiState.Loading(completed, current)
                        }
                        is ResearchEvent.Step -> {
                            if (event.node.isNotEmpty()) {
                                completed = completed + event.node
                                current = when (event.node) {
                                    "dataFetcher" -> "researcher"
                                    "researcher" -> "decisionMaker"
                                    else -> "decisionMaker"
                                }
                            }
                            _uiState.value = UiState.Loading(completed, current)
                        }
                        is ResearchEvent.Done -> {
                            val parsed = ResearchReport.fromJson(event.result)
                            if (parsed != null) {
                                _uiState.value = UiState.Success(parsed, event.result)
                            } else {
                                _uiState.value = UiState.Success(ResearchReport(decision = event.result), event.result)
                            }
                        }
                        is ResearchEvent.Error -> _uiState.value = UiState.Error(event.error)
                    }
                }
        }
    }
    
    fun reset() {
        _uiState.value = UiState.Idle
    }
}

