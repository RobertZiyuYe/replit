import { useState } from "react";
import { cn } from "@/lib/utils";
import { ChevronDownIcon, ChevronRightIcon, CheckIcon, ClockIcon, AlertCircleIcon, CogIcon } from "lucide-react";
import { CodeComparison } from "./code-comparison";
import type { StepData } from "@/lib/ai-reasoning-types";

interface ReasoningStepProps {
  step: StepData;
  onToggle: (stepNumber: number) => void;
}

const statusConfig = {
  pending: {
    icon: ClockIcon,
    bgColor: "bg-gray-50",
    borderColor: "border-gray-200",
    iconBg: "bg-gray-100",
    iconColor: "text-gray-400",
    textColor: "text-gray-700",
    badgeColor: "bg-gray-100 text-gray-500",
    badgeText: "Pending"
  },
  "in-progress": {
    icon: CogIcon,
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
    textColor: "text-blue-800",
    badgeColor: "bg-blue-100 text-blue-800",
    badgeText: "Processing"
  },
  completed: {
    icon: CheckIcon,
    bgColor: "bg-emerald-50",
    borderColor: "border-emerald-200",
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
    textColor: "text-emerald-800",
    badgeColor: "bg-emerald-100 text-emerald-800",
    badgeText: "Completed"
  },
  failed: {
    icon: AlertCircleIcon,
    bgColor: "bg-red-50",
    borderColor: "border-red-200",
    iconBg: "bg-red-100",
    iconColor: "text-red-600",
    textColor: "text-red-800",
    badgeColor: "bg-red-100 text-red-800",
    badgeText: "Failed"
  }
};

export function ReasoningStep({ step, onToggle }: ReasoningStepProps) {
  const config = statusConfig[step.status];
  const Icon = config.icon;
  const isPending = step.status === 'pending';
  const isInProgress = step.status === 'in-progress';

  return (
    <div className={cn("border rounded-lg", config.borderColor, config.bgColor, {
      "opacity-60": isPending && step.stepNumber > 3
    })}>
      <button 
        className={cn(
          "w-full p-4 text-left flex items-center justify-between transition-colors",
          !isPending && "hover:bg-opacity-80"
        )}
        onClick={() => !isPending && onToggle(step.stepNumber)}
        disabled={isPending}
      >
        <div className="flex items-center space-x-3">
          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", config.iconBg)}>
            <Icon className={cn("text-sm", config.iconColor, {
              "animate-spin": isInProgress && step.stepNumber === 3
            })} />
          </div>
          <div>
            <h3 className={cn("font-medium", config.textColor)}>{step.title}</h3>
            <p className="text-sm text-gray-500">{step.description}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-medium", config.badgeColor)}>
            {config.badgeText}
          </span>
          {!isPending && (
            <ChevronDownIcon 
              className={cn("text-gray-400 transition-transform", {
                "transform rotate-180": step.isExpanded
              })} 
              size={16} 
            />
          )}
        </div>
      </button>
      
      {step.isExpanded && step.details && !isPending && (
        <div className="px-4 pb-4 space-y-4">
          {/* AI Reasoning */}
          {step.details.reasoning && (
            <div className="bg-white rounded border p-3">
              <p className="text-xs text-gray-600 mb-2">AI Analysis:</p>
              <p className="text-sm text-gray-700">{step.details.reasoning}</p>
            </div>
          )}

          {/* Execution Metrics */}
          {step.details.metrics && (
            <div className="grid grid-cols-3 gap-4 text-sm">
              {Object.entries(step.details.metrics).map(([key, value]) => (
                <div key={key} className="bg-white rounded border p-3">
                  <div className="text-gray-600 font-medium capitalize">{key.replace(/([A-Z])/g, ' $1')}</div>
                  <div className="text-lg font-semibold text-gray-900">{value}</div>
                </div>
              ))}
            </div>
          )}

          {/* Errors */}
          {step.details.errors && step.details.errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h4 className="font-medium text-red-900 mb-2">Issues Detected</h4>
              <div className="space-y-2">
                {step.details.errors.map((error, index) => (
                  <div key={index} className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full mt-2"></div>
                    <span className="text-sm text-red-700">{error}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Code Changes */}
          {step.details.codeChanges && (
            <CodeComparison 
              before={step.details.codeChanges.before}
              after={step.details.codeChanges.after}
              isGenerating={isInProgress}
            />
          )}

          {/* Processing Indicator for Active Step */}
          {isInProgress && (
            <div className="flex items-center space-x-3 p-3 bg-blue-100 rounded">
              <div className="animate-spin">
                <CogIcon className="text-blue-600" size={16} />
              </div>
              <span className="text-sm text-blue-700">AI is processing this step...</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
