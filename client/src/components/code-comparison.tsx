interface CodeComparisonProps {
  before?: string;
  after?: string;
  isGenerating?: boolean;
}

export function CodeComparison({ before, after, isGenerating }: CodeComparisonProps) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      {/* Before Code */}
      <div className="bg-white rounded border">
        <div className="px-3 py-2 bg-red-50 border-b border-red-200">
          <p className="text-xs font-medium text-red-700">Before (Current)</p>
        </div>
        <div className="p-3 bg-gray-900 rounded-b">
          <pre className="text-xs text-gray-300 overflow-x-auto">
            <code>{before || "// Original code will appear here..."}</code>
          </pre>
        </div>
      </div>
      
      {/* After Code */}
      <div className="bg-white rounded border">
        <div className="px-3 py-2 bg-emerald-50 border-b border-emerald-200">
          <p className="text-xs font-medium text-emerald-700">After (Proposed)</p>
        </div>
        <div className="p-3 bg-gray-900 rounded-b relative">
          {isGenerating && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-500/20 to-transparent animate-pulse" />
          )}
          <pre className={`text-xs text-gray-300 overflow-x-auto ${isGenerating ? 'opacity-50' : ''}`}>
            <code>{after || "// AI is generating enhanced logic..."}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
