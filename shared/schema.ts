import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const aiReasoningSessions = pgTable("ai_reasoning_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  ruleName: text("rule_name").notNull(),
  status: text("status").notNull(), // 'running', 'completed', 'failed', 'paused'
  currentStep: integer("current_step").notNull().default(1),
  totalSteps: integer("total_steps").notNull().default(5),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
  progressPercentage: integer("progress_percentage").notNull().default(0),
  stepData: jsonb("step_data"), // Store step details and results
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertAiReasoningSessionSchema = createInsertSchema(aiReasoningSessions).omit({
  id: true,
  startedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type AiReasoningSession = typeof aiReasoningSessions.$inferSelect;
export type InsertAiReasoningSession = z.infer<typeof insertAiReasoningSessionSchema>;

// AI Reasoning types for real-time updates
export const aiReasoningStepSchema = z.object({
  stepNumber: z.number(),
  title: z.string(),
  status: z.enum(['pending', 'in-progress', 'completed', 'failed']),
  description: z.string(),
  details: z.object({
    executionTime: z.string().optional(),
    errors: z.array(z.string()).optional(),
    reasoning: z.string().optional(),
    codeChanges: z.object({
      before: z.string().optional(),
      after: z.string().optional(),
    }).optional(),
    metrics: z.record(z.union([z.string(), z.number()])).optional(),
  }).optional(),
});

export const aiReasoningUpdateSchema = z.object({
  sessionId: z.number(),
  type: z.enum(['step-update', 'progress-update', 'completion', 'error']),
  currentStep: z.number(),
  progressPercentage: z.number(),
  step: aiReasoningStepSchema.optional(),
  message: z.string().optional(),
});

export type AiReasoningStep = z.infer<typeof aiReasoningStepSchema>;
export type AiReasoningUpdate = z.infer<typeof aiReasoningUpdateSchema>;
