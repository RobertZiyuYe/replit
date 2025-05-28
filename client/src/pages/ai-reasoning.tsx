import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BrainIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AIReasoningModal } from "@/components/ai-reasoning-modal";
import { apiRequest } from "@/lib/queryClient";
import type { AiReasoningSession } from "@shared/schema";

export default function AIReasoningPage() {
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const queryClient = useQueryClient();

  // Fetch active sessions
  const { data: sessions = [], isLoading } = useQuery<AiReasoningSession[]>({
    queryKey: ['/api/ai-reasoning/sessions'],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  // Create new session mutation
  const createSessionMutation = useMutation({
    mutationFn: async (ruleName: string) => {
      const response = await apiRequest('POST', '/api/ai-reasoning/sessions', { ruleName });
      return response.json();
    },
    onSuccess: (newSession) => {
      queryClient.invalidateQueries({ queryKey: ['/api/ai-reasoning/sessions'] });
      setSelectedSession(newSession.id);
      setIsModalOpen(true);
    },
  });

  const handleCreateSession = () => {
    createSessionMutation.mutate("Email Validation Rule");
  };

  const handleOpenSession = (sessionId: number) => {
    setSelectedSession(sessionId);
    setIsModalOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatElapsedTime = (startedAt: string, completedAt?: string | null) => {
    const start = new Date(startedAt);
    const end = completedAt ? new Date(completedAt) : new Date();
    const elapsed = Math.floor((end.getTime() - start.getTime()) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto py-8 px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <BrainIcon className="text-blue-600" size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">AI Reasoning Dashboard</h1>
              <p className="text-gray-600">Monitor AI-powered test execution and reasoning</p>
            </div>
          </div>
          <Button onClick={handleCreateSession} disabled={createSessionMutation.isPending}>
            <PlusIcon size={16} className="mr-2" />
            Start New Test
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Active Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {sessions.filter(s => s.status === 'running').length}
              </div>
              <p className="text-sm text-gray-500">Currently processing</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Success Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {sessions.length > 0 
                  ? Math.round((sessions.filter(s => s.status === 'completed').length / sessions.length) * 100)
                  : 0}%
              </div>
              <p className="text-sm text-gray-500">Successful completions</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600">{sessions.length}</div>
              <p className="text-sm text-gray-500">All time</p>
            </CardContent>
          </Card>
        </div>

        {/* Sessions List */}
        <Card>
          <CardHeader>
            <CardTitle>Recent AI Reasoning Sessions</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
              </div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-8">
                <BrainIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No sessions yet</h3>
                <p className="text-gray-500 mb-4">Start your first AI reasoning session to see it here.</p>
                <Button onClick={handleCreateSession} disabled={createSessionMutation.isPending}>
                  <PlusIcon size={16} className="mr-2" />
                  Start First Session
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {sessions.map((session) => (
                  <div 
                    key={session.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => handleOpenSession(session.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <BrainIcon className="text-blue-600" size={18} />
                        </div>
                        <div>
                          <h3 className="font-medium text-gray-900">{session.ruleName}</h3>
                          <p className="text-sm text-gray-500">
                            Step {session.currentStep} of {session.totalSteps} • {session.progressPercentage}% complete
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="text-right text-sm text-gray-500">
                          <div>Started {new Date(session.startedAt).toLocaleTimeString()}</div>
                          <div>{formatElapsedTime(session.startedAt, session.completedAt)} elapsed</div>
                        </div>
                        <Badge className={getStatusColor(session.status)}>
                          {session.status}
                        </Badge>
                      </div>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${session.progressPercentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* AI Reasoning Modal */}
      <AIReasoningModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        sessionId={selectedSession}
        ruleName="Email Validation Rule"
      />
    </div>
  );
}
