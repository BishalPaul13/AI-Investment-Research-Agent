// ─────────────────────────────────────────────────────────────────────────────
//  server.js  —  The backend web server
//
//  Think of this file as a "waiter" in a restaurant:
//    1. The frontend (React) is the customer placing an order.
//    2. This server receives the order (company name).
//    3. It passes the order to the AI agent (workflow.js) to cook it.
//    4. As each step finishes, it streams the progress back to the frontend.
//    5. When everything is done, it sends the final result.
// ─────────────────────────────────────────────────────────────────────────────

// ── 1. IMPORTS ────────────────────────────────────────────────────────────────
// These are npm packages we installed. Think of them as tools we're borrowing.

import express from 'express';     // Express creates the web server (handles HTTP requests)
import cors from 'cors';           // CORS lets our React frontend (port 5173) talk to this
                                   // server (port 5000). Without it, the browser blocks the request.
import dotenv from 'dotenv';       // dotenv reads our .env file so we can use GROQ_API_KEY safely
                                   // instead of hardcoding secrets in the code.
import { runInvestmentAgent } from './agent/workflow.js'; // Our AI agent logic lives here

// ── 2. SETUP ──────────────────────────────────────────────────────────────────

dotenv.config();                  // Load .env file → process.env.GROQ_API_KEY is now available

const app = express();            // Create the server app
app.use(cors());                  // Allow cross-origin requests (React → Node)
app.use(express.json());          // Automatically parse JSON from request bodies

const PORT = process.env.PORT || 5000; // Use PORT from .env, or default to 5000

// ── 2.5 HEALTH CHECK (For UptimeRobot) ────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// ── 3. THE MAIN API ROUTE ─────────────────────────────────────────────────────
//
//  When the user clicks "Analyse" in React, it sends a POST request to:
//    POST http://localhost:5000/api/research
//    Body: { "companyName": "Apple" }
//
//  Instead of waiting until everything is done to respond, we use
//  SSE (Server-Sent Events) to stream updates one by one.
//
//  SSE works like a live scoreboard: the connection stays open and we
//  push new messages whenever something happens — without the client asking.

app.post('/api/research', async (req, res) => {

  // Step A: Read the company name from the request body
  const { companyName } = req.body;

  // Step B: Validate — don't proceed if company name is missing
  if (!companyName) {
    return res.status(400).json({ error: 'Company name is required' });
  }

  // Step C: Switch the response into "streaming mode" (SSE)
  //         These 3 headers tell the browser: "keep this connection open,
  //         I'll keep sending you text over time."
  res.setHeader('Content-Type', 'text/event-stream'); // SSE format
  res.setHeader('Cache-Control', 'no-cache');          // Don't cache streamed data
  res.setHeader('Connection', 'keep-alive');           // Keep connection open

  // Step D: Helper function — sends one SSE message to the frontend
  //         SSE messages look like this over the wire:
  //           event: step
  //           data: {"node":"researcher","label":"Researching..."}
  //
  //         The React app reads these and updates the UI in real time.
  const sendEvent = (eventType, data) => {
    res.write(`event: ${eventType}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`); // \n\n marks the end of one event
  };

  try {
    // Step E: Tell the frontend we're starting
    sendEvent('start', { message: `Starting research on ${companyName}...` });

    // Step F: Run the AI agent
    //         runInvestmentAgent does all the heavy lifting (LangGraph + Groq LLM).
    //         The second argument is a callback — it runs after EACH agent node
    //         finishes, so we can stream intermediate steps to the UI.
    const result = await runInvestmentAgent(companyName, (stepInfo) => {
      sendEvent('step', stepInfo); // e.g. "Researcher done", "Decision Maker done"
    });

    // Step G: Agent finished — send the complete result and close the connection
    sendEvent('done', result);
    res.end(); // Close the SSE stream

  } catch (error) {
    // If something went wrong, send an error event so the UI can show it
    console.error('Agent Error:', error.message);
    sendEvent('error', { message: error.message || 'Something went wrong' });
    res.end();
  }
});

// ── 4. START THE SERVER ───────────────────────────────────────────────────────
// app.listen() tells Node.js to start listening for incoming HTTP requests.

app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});