export interface AIReasoningState {
  sessionId: number | null;
  isOpen: boolean;
  currentStep: number;
  totalSteps: number;
  progressPercentage: number;
  ruleName: string;
  startedAt: Date | null;
  elapsedTime: string;
  status: 'running' | 'completed' | 'failed' | 'paused';
  steps: StepData[];
}

export interface StepData {
  stepNumber: number;
  title: string;
  status: 'pending' | 'in-progress' | 'completed' | 'failed';
  description: string;
  isExpanded: boolean;
  details?: {
    executionTime?: string;
    errors?: string[];
    reasoning?: string;
    codeChanges?: {
      before?: string;
      after?: string;
    };
    metrics?: Record<string, string | number>;
  };
}

export interface WebSocketMessage {
  sessionId: number;
  type: 'step-update' | 'progress-update' | 'completion' | 'error';
  currentStep: number;
  progressPercentage: number;
  step?: StepData;
  message?: string;
}
