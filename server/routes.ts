import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { aiReasoningUpdateSchema, type AiReasoningUpdate, type AiReasoningStep } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time AI reasoning updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Store WebSocket connections by session ID
  const sessionConnections = new Map<number, Set<WebSocket>>();

  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'subscribe' && data.sessionId) {
          // Subscribe to a specific reasoning session
          if (!sessionConnections.has(data.sessionId)) {
            sessionConnections.set(data.sessionId, new Set());
          }
          sessionConnections.get(data.sessionId)!.add(ws);
          console.log(`Client subscribed to session ${data.sessionId}`);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      // Remove connection from all sessions
      sessionConnections.forEach((connections) => {
        connections.delete(ws);
      });
      console.log('WebSocket client disconnected');
    });
  });

  // Broadcast update to all subscribers of a session
  function broadcastToSession(sessionId: number, update: AiReasoningUpdate) {
    const connections = sessionConnections.get(sessionId);
    if (connections) {
      const message = JSON.stringify(update);
      connections.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(message);
        }
      });
    }
  }

  // API Routes
  app.post('/api/ai-reasoning/sessions', async (req, res) => {
    try {
      const { ruleName, userId = 1 } = req.body;
      
      const session = await storage.createAiReasoningSession({
        userId,
        ruleName,
        status: 'running',
        currentStep: 1,
        totalSteps: 5,
        progressPercentage: 0,
        stepData: null,
        completedAt: null,
      });

      // Start the AI reasoning simulation
      simulateAiReasoning(session.id, broadcastToSession);

      res.json(session);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create AI reasoning session' });
    }
  });

  app.get('/api/ai-reasoning/sessions/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const session = await storage.getAiReasoningSession(id);
      
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      res.json(session);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get session' });
    }
  });

  app.get('/api/ai-reasoning/sessions', async (req, res) => {
    try {
      const userId = req.query.userId ? parseInt(req.query.userId as string) : 1;
      const sessions = await storage.getActiveSessionsByUser(userId);
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get sessions' });
    }
  });

  app.post('/api/ai-reasoning/sessions/:id/pause', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const session = await storage.updateAiReasoningSession(id, { status: 'paused' });
      
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      broadcastToSession(id, {
        sessionId: id,
        type: 'step-update',
        currentStep: session.currentStep,
        progressPercentage: session.progressPercentage,
        message: 'Session paused by user',
      });

      res.json(session);
    } catch (error) {
      res.status(500).json({ error: 'Failed to pause session' });
    }
  });

  app.post('/api/ai-reasoning/sessions/:id/stop', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const session = await storage.updateAiReasoningSession(id, { 
        status: 'failed',
        completedAt: new Date(),
      });
      
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      broadcastToSession(id, {
        sessionId: id,
        type: 'error',
        currentStep: session.currentStep,
        progressPercentage: session.progressPercentage,
        message: 'Session stopped by user',
      });

      res.json(session);
    } catch (error) {
      res.status(500).json({ error: 'Failed to stop session' });
    }
  });

  return httpServer;
}

// Simulate AI reasoning process
async function simulateAiReasoning(sessionId: number, broadcast: (sessionId: number, update: AiReasoningUpdate) => void) {
  const steps: AiReasoningStep[] = [
    {
      stepNumber: 1,
      title: "Execute Code",
      status: 'pending',
      description: "Run your validation rule",
      details: {
        executionTime: "2.34s",
        reasoning: "Executed validation rule for email format checking. Rule successfully ran but identified pattern matching issues.",
        metrics: {
          "recordsProcessed": 1247,
          "failedRecords": 89,
          "executionTime": "2.34s"
        }
      }
    },
    {
      stepNumber: 2,
      title: "Analyze Results",
      status: 'pending',
      description: "AI identifies errors",
      details: {
        executionTime: "1.8s",
        reasoning: "Identified regex pattern is too restrictive. Missing support for common email formats with hyphens, underscores, and plus signs.",
        errors: [
          "Pattern rejects emails with hyphens (user-name@domain.com)",
          "Pattern rejects emails with underscores (user_name@domain.com)",
          "Pattern rejects emails with plus signs (user+tag@domain.com)"
        ]
      }
    },
    {
      stepNumber: 3,
      title: "Generate Fix",
      status: 'pending',
      description: "AI modifies code",
      details: {
        executionTime: "4.2s",
        reasoning: "Analyzing email RFC specifications to create a more comprehensive regex pattern that supports standard email formats while maintaining security.",
        codeChanges: {
          before: `const emailRegex = /^[a-zA-Z0-9]+@[a-zA-Z0-9]+\\.[a-zA-Z]{2,}$/;

function validateEmail(email) {
  return emailRegex.test(email);
}`,
          after: `const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$/;

function validateEmail(email) {
  return emailRegex.test(email) && 
         email.length <= 254;
}`
        }
      }
    },
    {
      stepNumber: 4,
      title: "Test Again",
      status: 'pending',
      description: "Execute updated code",
      details: {
        executionTime: "1.9s",
        reasoning: "Re-running validation with improved regex pattern. Testing against the same dataset to verify fixes.",
        metrics: {
          "recordsProcessed": 1247,
          "failedRecords": 3,
          "successRate": "99.8%"
        }
      }
    },
    {
      stepNumber: 5,
      title: "Success",
      status: 'pending',
      description: "Rule runs without errors",
      details: {
        reasoning: "Validation rule now successfully handles all test cases. Email pattern recognition improved significantly.",
        metrics: {
          "totalTime": "10.2s",
          "improvementRate": "96.6%",
          "confidence": "99.8%"
        }
      }
    }
  ];

  // Simulate step progression
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const progressPercentage = Math.round(((i + 1) / steps.length) * 100);

    // Start step
    step.status = 'in-progress';
    await storage.updateAiReasoningSession(sessionId, {
      currentStep: step.stepNumber,
      progressPercentage: i > 0 ? Math.round((i / steps.length) * 100) : 0,
    });

    broadcast(sessionId, {
      sessionId,
      type: 'step-update',
      currentStep: step.stepNumber,
      progressPercentage: i > 0 ? Math.round((i / steps.length) * 100) : 0,
      step,
    });

    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));

    // Complete step
    step.status = 'completed';
    await storage.updateAiReasoningSession(sessionId, {
      currentStep: step.stepNumber,
      progressPercentage,
    });

    broadcast(sessionId, {
      sessionId,
      type: 'step-update',
      currentStep: step.stepNumber,
      progressPercentage,
      step,
    });

    // Small delay before next step
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Mark session as completed
  await storage.updateAiReasoningSession(sessionId, {
    status: 'completed',
    completedAt: new Date(),
  });

  broadcast(sessionId, {
    sessionId,
    type: 'completion',
    currentStep: 5,
    progressPercentage: 100,
    message: 'AI reasoning process completed successfully',
  });
}
