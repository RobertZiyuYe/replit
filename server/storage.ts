import { users, aiReasoningSessions, type User, type InsertUser, type AiReasoningSession, type InsertAiReasoningSession } from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // AI Reasoning Session methods
  createAiReasoningSession(session: InsertAiReasoningSession): Promise<AiReasoningSession>;
  getAiReasoningSession(id: number): Promise<AiReasoningSession | undefined>;
  updateAiReasoningSession(id: number, updates: Partial<AiReasoningSession>): Promise<AiReasoningSession | undefined>;
  getActiveSessionsByUser(userId: number): Promise<AiReasoningSession[]>;
  getAllActiveSessions(): Promise<AiReasoningSession[]>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private aiReasoningSessions: Map<number, AiReasoningSession>;
  private currentUserId: number;
  private currentSessionId: number;

  constructor() {
    this.users = new Map();
    this.aiReasoningSessions = new Map();
    this.currentUserId = 1;
    this.currentSessionId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createAiReasoningSession(insertSession: InsertAiReasoningSession): Promise<AiReasoningSession> {
    const id = this.currentSessionId++;
    const session: AiReasoningSession = {
      ...insertSession,
      id,
      startedAt: new Date(),
      completedAt: null,
    };
    this.aiReasoningSessions.set(id, session);
    return session;
  }

  async getAiReasoningSession(id: number): Promise<AiReasoningSession | undefined> {
    return this.aiReasoningSessions.get(id);
  }

  async updateAiReasoningSession(id: number, updates: Partial<AiReasoningSession>): Promise<AiReasoningSession | undefined> {
    const session = this.aiReasoningSessions.get(id);
    if (!session) return undefined;

    const updatedSession = { ...session, ...updates };
    this.aiReasoningSessions.set(id, updatedSession);
    return updatedSession;
  }

  async getActiveSessionsByUser(userId: number): Promise<AiReasoningSession[]> {
    return Array.from(this.aiReasoningSessions.values()).filter(
      (session) => session.userId === userId && session.status === 'running'
    );
  }

  async getAllActiveSessions(): Promise<AiReasoningSession[]> {
    return Array.from(this.aiReasoningSessions.values()).filter(
      (session) => session.status === 'running'
    );
  }
}

export const storage = new MemStorage();
