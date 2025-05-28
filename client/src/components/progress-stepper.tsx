import { cn } from "@/lib/utils";
import { CheckIcon, PlayIcon, CogIcon, CheckCircleIcon, ClockIcon } from "lucide-react";

interface ProgressStepperProps {
  currentStep: number;
  totalSteps: number;
  progressPercentage: number;
  steps: Array<{
    stepNumber: number;
    title: string;
    description: string;
    status: 'pending' | 'in-progress' | 'completed' | 'failed';
  }>;
}

const stepIcons = {
  1: PlayIcon,
  2: CheckIcon,
  3: CogIcon,
  4: PlayIcon,
  5: CheckCircleIcon,
};

export function ProgressStepper({ currentStep, progressPercentage, steps }: ProgressStepperProps) {
  return (
    <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
      <div className="flex items-center justify-between relative">
        {/* Progress Line */}
        <div className="absolute top-6 left-0 right-0 h-0.5 bg-gray-200">
          <div 
            className="h-full bg-blue-600 transition-all duration-1000 ease-out"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        
        {steps.map((step, index) => {
          const Icon = stepIcons[step.stepNumber as keyof typeof stepIcons] || ClockIcon;
          const isActive = step.stepNumber === currentStep;
          const isCompleted = step.status === 'completed';
          const isInProgress = step.status === 'in-progress';
          const isPending = step.status === 'pending';
          
          return (
            <div key={step.stepNumber} className="flex flex-col items-center relative bg-gray-50 px-2">
              <div 
                className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center text-white mb-2 border-4 border-gray-50 transition-all duration-300",
                  {
                    "bg-green-600": isCompleted,
                    "bg-blue-600": isInProgress,
                    "bg-amber-500": isActive && !isCompleted,
                    "bg-gray-200 text-gray-600": isPending && !isActive,
                  }
                )}
              >
                {isInProgress ? (
                  <CogIcon className={cn("w-5 h-5", isInProgress && "animate-spin")} />
                ) : (
                  <Icon className="w-5 h-5" />
                )}
              </div>
              <div className="text-center">
                <div className={cn("text-sm font-medium", {
                  "text-gray-900": isCompleted || isInProgress,
                  "text-gray-500": isPending && !isActive,
                })}>
                  {step.title}
                </div>
                <div className={cn("text-xs mt-1", {
                  "text-green-600": isCompleted,
                  "text-blue-600": isInProgress,
                  "text-gray-400": isPending && !isActive,
                })}>
                  {isCompleted ? "Completed" : 
                   isInProgress ? "Processing..." : 
                   "Pending"}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
