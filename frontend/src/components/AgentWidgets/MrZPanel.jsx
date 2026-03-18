import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Loader2, TrendingUp, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import apiService from '@/services/api';

export const MrZPanel = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeAction, setActiveAction] = useState(null);
  const [showFull, setShowFull] = useState(false);

  // Load real project for context
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const currentProjectId = projectId || 'proj_001';
        const data = await apiService.getProject(currentProjectId);
        setProject(data);
      } catch (err) {
        console.error('Failed to load project for MrZ context:', err);
      }
    };
    fetchProject();
  }, [projectId]);

  const handleAction = async (action, actionName) => {
    setActiveAction(action);
    setLoading(true);
    setResult(null);
    setShowFull(false);

    toast.loading(`Mr. Z analyzing: ${actionName}...`, { id: action });

    const currentProjectId = projectId || project?.project_id || 'proj_001';
    const domain = project?.domain || 'Technology';
    const objectives = project?.objectives || '';
    const keywords = project?.scope_keywords || [];

    try {
      const currentProjectId = projectId || project?.project_id || 'proj_001';
      let apiResult;

      switch (action) {
        case 'implications':
          apiResult = await apiService.callAgent('strategy/landscape-implications', {
            project_id: currentProjectId,
            parameters: { landscape: domain, focus: keywords.join(', ') }
          });
          break;
        case 'strategy':
          apiResult = await apiService.callAgent('strategy/executive-brief', {
            project_id: currentProjectId,
            parameters: { topic: 'Evidence Translation', domain, objectives, audience: 'Strategy Team' }
          });
          break;
        case 'build_buy_partner':
          apiResult = await apiService.callAgent('strategy/build-buy-partner', {
            project_id: currentProjectId,
            parameters: { technology: domain, objectives }
          });
          break;
        case 'exec_brief':
          apiResult = await apiService.callAgent('strategy/executive-brief', {
            project_id: currentProjectId,
            parameters: { topic: 'IP Portfolio Summary', domain, objectives, audience: 'C-suite' }
          });
          break;
        default:
          throw new Error('Unknown action');
      }

      // Extract LLM text — strategy endpoints use different keys
      const resultText =
        apiResult.results?.strategic_analysis ||
        apiResult.results?.analysis ||
        apiResult.results?.brief ||
        apiResult.results?.recommendation ||
        JSON.stringify(apiResult.results);

      setResult({
        action: actionName,
        summary: resultText,
        confidence: apiResult.confidence,
        executionMs: apiResult.execution_time_ms,
        status: apiResult.status,
      });

      if (apiResult.status === 'success') {
        toast.success(`${actionName} completed!`, {
          id: action,
          description: `Confidence: ${(apiResult.confidence * 100).toFixed(0)}%`
        });
      } else {
        toast.error(`${actionName} failed`, {
          id: action,
          description: apiResult.results?.error || 'Unknown error'
        });
      }
    } catch (error) {
      console.error('Strategy action failed:', error);
      toast.error(`${actionName} failed`, {
        id: action,
        description: error.message || 'Check your OpenAI API key configuration'
      });
    } finally {
      setLoading(false);
      setActiveAction(null);
    }
  };

  const actions = [
    { id: 'implications', label: 'Summarize Landscape Implications', testId: 'landscape-implications-btn' },
    { id: 'strategy', label: 'Translate Evidence to Strategy', testId: 'translate-evidence-btn' },
    { id: 'build_buy_partner', label: 'Recommend Build/Buy/Partner', testId: 'build-buy-partner-btn' },
    { id: 'exec_brief', label: 'Draft Executive Brief', testId: 'draft-exec-brief-btn' },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-warning" />
        <h3 className="text-sm font-semibold text-foreground">Strategic Insights</h3>
      </div>

      {/* Project context pill */}
      {project && (
        <div className="bg-warning-bg border border-warning/30 rounded-md px-3 py-2 text-xs text-warning font-medium">
          Context: <span className="font-bold">{project.domain}</span>
          {project.objectives && (
            <span className="ml-1 text-warning/70">· {project.objectives.substring(0, 60)}...</span>
          )}
        </div>
      )}

      <div className="space-y-3">
        {actions.map((action) => (
          <Button
            key={action.id}
            onClick={() => handleAction(action.id, action.label)}
            disabled={loading}
            data-testid={action.testId}
            className="w-full justify-start bg-warning text-white hover:bg-warning/90 disabled:opacity-50"
          >
            {loading && activeAction === action.id ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : null}
            {action.label}
          </Button>
        ))}
      </div>

      {result && (
        <div className="bg-warning-bg border border-warning/30 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-warning" />
            <h4 className="text-sm font-semibold text-foreground">{result.action}</h4>
          </div>

          {/* LLM result text */}
          <div className="bg-white border border-border rounded-md p-3">
            <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">
              {showFull ? result.summary : result.summary?.substring(0, 400) + (result.summary?.length > 400 ? '...' : '')}
            </p>
            {result.summary?.length > 400 && (
              <button
                className="flex items-center gap-1 mt-2 text-xs font-medium text-warning hover:text-warning/80"
                onClick={() => setShowFull(!showFull)}
              >
                {showFull ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {showFull ? 'Show less' : 'Show full analysis'}
              </button>
            )}
          </div>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-warning/20">
            <span className="text-muted-foreground">Confidence</span>
            <span className="font-semibold text-foreground">{(result.confidence * 100).toFixed(0)}%</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Processing Time</span>
            <span className="font-semibold text-foreground">{(result.executionMs / 1000).toFixed(1)}s</span>
          </div>
        </div>
      )}
    </div>
  );
};