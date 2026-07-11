import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { runInvestmentAgent } from './agent/workflow.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Health check endpoint for monitoring (e.g., UptimeRobot)
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// Main API route for investment research
// Uses Server-Sent Events (SSE) to stream intermediate progress steps to the frontend
app.post('/api/research', async (req, res) => {
  const { companyName } = req.body;

  if (!companyName) {
    return res.status(400).json({ error: 'Company name is required' });
  }

  // Configure SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const sendEvent = (eventType, data) => {
    res.write(`event: ${eventType}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    sendEvent('start', { message: `Starting research on ${companyName}...` });

    // Run the agent, passing a callback to stream node completion events
    const result = await runInvestmentAgent(companyName, (stepInfo) => {
      sendEvent('step', stepInfo);
    });

    sendEvent('done', result);
    res.end();

  } catch (error) {
    console.error('Agent Error:', error.message);
    sendEvent('error', { message: error.message || 'An error occurred during analysis' });
    res.end();
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});