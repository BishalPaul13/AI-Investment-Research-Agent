package com.example.investmentresearchagent.data.network

import com.example.investmentresearchagent.data.model.ResearchEvent
import com.example.investmentresearchagent.data.model.ResearchRequest
import com.google.gson.Gson
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okhttp3.sse.EventSource
import okhttp3.sse.EventSourceListener
import okhttp3.sse.EventSources
import java.util.concurrent.TimeUnit

class SseClient {

    private val client = OkHttpClient.Builder()
        .readTimeout(0, TimeUnit.MILLISECONDS) // SSE needs no read timeout
        .build()

    private val gson = Gson()
    private val factory = EventSources.createFactory(client)

    fun startResearch(companyName: String): Flow<ResearchEvent> = callbackFlow {
        val requestBody = gson.toJson(ResearchRequest(companyName))
            .toRequestBody("application/json".toMediaType())

        val request = Request.Builder()
            .url("http://127.0.0.1:5000/api/research") // 127.0.0.1 avoids IPv6 localhost resolution issues with adb reverse
            .header("Accept", "text/event-stream")
            .post(requestBody)
            .build()

        val listener = object : EventSourceListener() {
            override fun onEvent(eventSource: EventSource, id: String?, type: String?, data: String) {
                super.onEvent(eventSource, id, type, data)
                try {
                    // Try to parse basic JSON structure from the SSE stream
                    val parsedData = gson.fromJson(data, Map::class.java)
                    
                    val event = when (type) {
                        "start" -> ResearchEvent.Start(parsedData["message"]?.toString() ?: "Starting...")
                        "step" -> ResearchEvent.Step(
                            message = parsedData["message"]?.toString() ?: "Processing step",
                            node = parsedData["node"]?.toString() ?: ""
                        )
                        "done" -> ResearchEvent.Done(data) // Send raw JSON of the final result for UI parsing
                        "error" -> ResearchEvent.Error(parsedData["message"]?.toString() ?: "An error occurred")
                        else -> null
                    }
                    
                    event?.let { trySend(it) }
                } catch (e: Exception) {
                    trySend(ResearchEvent.Error("Failed to parse event: ${e.message}"))
                }
            }

            override fun onClosed(eventSource: EventSource) {
                super.onClosed(eventSource)
                close()
            }

            override fun onFailure(eventSource: EventSource, t: Throwable?, response: Response?) {
                super.onFailure(eventSource, t, response)
                val errorMessage = when {
                    t != null -> t.message ?: "Unknown error"
                    response != null -> "HTTP ${response.code}: ${response.message}"
                    else -> "Unknown network failure"
                }
                trySend(ResearchEvent.Error(errorMessage))
                close(t)
            }
        }

        val eventSource = factory.newEventSource(request, listener)

        awaitClose {
            eventSource.cancel()
        }
    }
}
