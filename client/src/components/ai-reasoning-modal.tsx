import { useEffect, useState, useCallback } from "react";
import { XIcon, BrainIcon, PauseIcon, Pause } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ProgressStepper } from "./progress-stepper";
import { ReasoningStep } from "./reasoning-step";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest } from "@/lib/queryClient";
import type { AIReasoningState, StepData, WebSocketMessage } from "@/lib/ai-reasoning-types";

interface AIReasoningModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId: number | null;
  ruleName?: string;
}

const initialSteps: StepData[] = [
  {
    stepNumber: 1,
    title: "Execute code",
    status: 'pending',
    description: "Run your validation rule",
    isExpanded: false,
  },
  {
    stepNumber: 2,
    title: "Analyze results", 
    status: 'pending',
    description: "AI identifies errors",
    isExpanded: false,
  },
  {
    stepNumber: 3,
    title: "Generate fix",
    status: 'pending', 
    description: "AI modifies code",
    isExpanded: false,
  },
  {
    stepNumber: 4,
    title: "Test again",
    status: 'pending',
    description: "Execute updated code", 
    isExpanded: false,
  },
  {
    stepNumber: 5,
    title: "Success",
    status: 'pending',
    description: "Rule runs without errors",
    isExpanded: false,
  },
];

export function AIReasoningModal({ isOpen, onClose, sessionId, ruleName = "Email Validation Rule" }: AIReasoningModalProps) {
  const [state, setState] = useState<AIReasoningState>({
    sessionId,
    isOpen,
    currentStep: 1,
    totalSteps: 5,
    progressPercentage: 0,
    ruleName,
    startedAt: null,
    elapsedTime: "0s",
    status: 'running',
    steps: initialSteps,
  });

  // Calculate elapsed time
  useEffect(() => {
    if (!state.startedAt || state.status !== 'running') return;

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - state.startedAt!.getTime()) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      setState(prev => ({
        ...prev,
        elapsedTime: minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, [state.startedAt, state.status]);

  // Handle WebSocket messages
  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    setState(prev => {
      const newSteps = [...prev.steps];
      
      if (message.step) {
        const stepIndex = newSteps.findIndex(s => s.stepNumber === message.step!.stepNumber);
        if (stepIndex !== -1) {
          newSteps[stepIndex] = {
            ...newSteps[stepIndex],
            ...message.step,
            isExpanded: message.step.status === 'completed' ? true : newSteps[stepIndex].isExpanded,
          };
        }
      }

      return {
        ...prev,
        currentStep: message.currentStep,
        progressPercentage: message.progressPercentage,
        steps: newSteps,
        status: message.type === 'completion' ? 'completed' : 
                message.type === 'error' ? 'failed' : prev.status,
      };
    });
  }, []);

  const { isConnected } = useWebSocket(sessionId, handleWebSocketMessage);

  // Initialize session start time
  useEffect(() => {
    if (sessionId && !state.startedAt) {
      setState(prev => ({
        ...prev,
        startedAt: new Date(),
      }));
    }
  }, [sessionId, state.startedAt]);

  const handleToggleStep = (stepNumber: number) => {
    setState(prev => ({
      ...prev,
      steps: prev.steps.map(step => 
        step.stepNumber === stepNumber 
          ? { ...step, isExpanded: !step.isExpanded }
          : step
      )
    }));
  };

  const handlePause = async () => {
    if (!sessionId) return;
    try {
      await apiRequest('POST', `/api/ai-reasoning/sessions/${sessionId}/pause`);
    } catch (error) {
      console.error('Failed to pause session:', error);
    }
  };

  const handleStop = async () => {
    if (!sessionId) return;
    try {
      await apiRequest('POST', `/api/ai-reasoning/sessions/${sessionId}/stop`);
      onClose();
    } catch (error) {
      console.error('Failed to stop session:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
        {/* Modal Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <BrainIcon className="text-blue-600" size={20} />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">AI Reasoning Process</h2>
              <p className="text-sm text-gray-500">{state.ruleName}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {!isConnected && (
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" title="Disconnected" />
            )}
            <Button variant="ghost" size="sm" onClick={onClose}>
              <XIcon size={20} />
            </Button>
          </div>
        </div>

        {/* Progress Stepper */}
        <ProgressStepper 
          currentStep={state.currentStep}
          totalSteps={state.totalSteps}
          progressPercentage={state.progressPercentage}
          steps={state.steps}
        />

        {/* Main Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-200px)] p-6 space-y-6">
          {state.steps.map((step) => (
            <ReasoningStep
              key={step.stepNumber}
              step={step}
              onToggle={handleToggleStep}
            />
          ))}
        </div>

        {/* Modal Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <div className="flex items-center space-x-1">
              <span>Elapsed: {state.elapsedTime}</span>
            </div>
            <span className="mx-2">•</span>
            <span>{state.progressPercentage}% complete</span>
          </div>
          <div className="flex space-x-3">
            {state.status === 'running' && (
              <>
                <Button variant="outline" size="sm" onClick={handlePause}>
                  <PauseIcon size={16} className="mr-2" />
                  Pause
                </Button>
                <Button variant="destructive" size="sm" onClick={handleStop}>
                  <Pause size={16} className="mr-2" />
                  Stop
                </Button>
              </>
            )}
            {state.status !== 'running' && (
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
