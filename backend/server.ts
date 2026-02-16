import { readFileSync } from 'fs';
import express from 'express';
import cors from 'cors';
import { InMemorySessionService, Runner } from '@google/adk';
import { rootAgent } from './agent.js';

// Load .env
const envFile = readFileSync('.env', 'utf-8');
for (const line of envFile.split('\n')) {
  const [key, ...rest] = line.split('=');
  if (key?.trim() && rest.length) {
    process.env[key.trim()] = rest.join('=').trim();
  }
}

const app = express();
app.use(cors());
app.use(express.json());

const APP_NAME = 'finance_agent';
const sessionService = new InMemorySessionService();
const runner = new Runner({ agent: rootAgent, appName: APP_NAME, sessionService });

async function ensureSession(userId: string, sessionId: string) {
  try {
    const session = await sessionService.getSession({
      appName: APP_NAME,
      userId,
      sessionId,
    });
    if (session) return session;
  } catch {
    // session doesn't exist yet
  }
  return sessionService.createSession({
    appName: APP_NAME,
    userId,
    sessionId,
  });
}

// SSE streaming endpoint
app.post('/run_sse', async (req, res) => {
  const { userId, sessionId, newMessage } = req.body;

  await ensureSession(userId, sessionId);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    for await (const event of runner.runAsync({
      userId,
      sessionId,
      newMessage: {
        role: newMessage.role ?? 'user',
        parts: newMessage.parts,
      },
    })) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  } catch (err) {
    console.error('Agent error:', err);
    res.write(
      `data: ${JSON.stringify({
        content: {
          role: 'model',
          parts: [{ text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
        },
      })}\n\n`,
    );
  }

  res.write('data: [DONE]\n\n');
  res.end();
});

const PORT = 8000;
app.listen(PORT, () => {
  console.log(`Agent server running on http://localhost:${PORT}`);
});
