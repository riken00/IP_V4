import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Loader2, ExternalLink, Info, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { toast } from 'sonner';
import apiService from '@/services/api';

export const IPResearchPanel = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastRun, setLastRun] = useState(null);
  const [activeAction, setActiveAction] = useState(null);
  const [showFullResult, setShowFullResult] = useState(false);

  // Load the real project so we can pass its domain/keywords to agents
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const currentProjectId = projectId || 'proj_001';
        const data = await apiService.getProject(currentProjectId);
        setProject(data);
      } catch (err) {
        console.error('Failed to load project for agent context:', err);
      }
    };
    fetchProject();
  }, [projectId]);

  const handleAction = async (action, actionName) => {
    setActiveAction(action);
    setLoading(true);
    setLastRun(null);
    setShowFullResult(false);

    toast.loading(`Running ${actionName}...`, { id: action });

    const currentProjectId = projectId || project?.project_id || 'proj_001';
    // Use real project metadata as agent parameters
    const domain = project?.domain || 'Technology';
    const keywords = project?.scope_keywords || [];
    const objectives = project?.objectives || '';

    try {
      let result;

      switch (action) {
        case 'taxonomy':
          result = await apiService.callAgent('research/generate-taxonomy', {
            project_id: currentProjectId,
            parameters: { domain, keywords }
          });
          break;
        case 'landscape':
          result = await apiService.callAgent('research/landscape-scan', {
            project_id: currentProjectId,
            parameters: { domain, focus_areas: keywords }
          });
          break;
        case 'rank':
          result = await apiService.callAgent('research/rank-patents', {
            project_id: currentProjectId,
            parameters: { criteria: 'relevance', domain }
          });
          break;
        case 'claim_map':
          result = await apiService.callAgent('research/claim-map', {
            project_id: currentProjectId,
            parameters: { invention: objectives || domain }
          });
          break;
        case 'prior_art':
          result = await apiService.callAgent('research/prior-art-pack', {
            project_id: currentProjectId,
            parameters: { invention: objectives || domain, domain }
          });
          break;
        case 'fto_triage':
          result = await apiService.callAgent('research/fto-analysis', {
            project_id: currentProjectId,
            parameters: { product: objectives || domain, jurisdiction: 'US', domain }
          });
          break;
        case 'standards_scan':
          result = await apiService.callAgent('research/standards-scan', {
            project_id: currentProjectId,
            parameters: { domain, keywords }
          });
          break;
        case 'evidence_brief':
          result = await apiService.generateEvidenceBrief(currentProjectId);
          break;
        case 'find_partners':
          result = await apiService.callAgent('scouting/find-partners', {
            project_id: currentProjectId,
            parameters: { technology: domain, type: 'all' }
          });
          break;
        default:
          throw new Error('Unknown action');
      }

      // Extract the LLM text from the result — each endpoint uses a different key
      const resultText =
        result.results?.taxonomy_response ||
        result.results?.analysis ||
        result.results?.ranked_patents ||
        result.results?.claim_map ||
        result.results?.prior_art_pack ||
        result.results?.fto_analysis ||
        result.results?.brief ||
        (result.results?.executive_snapshot ? "AI Briefing Generated Successfully" : null) ||
        JSON.stringify(result.results);

      const runResult = {
        action,
        action_label: actionName,
        timestamp: new Date().toISOString(),
        confidence: result.confidence,
        resultsCount: result.results_count,
        status: result.status,
        text: resultText,
        executionMs: result.execution_time_ms,
      };

      setLastRun(runResult);

      if (result.status === 'success') {
        // Determine which page this result pertains to for the navigate button
        const pageMap = {
          landscape: 'landscape',
          fto_triage: 'fto',
          prior_art: 'evidence',
          evidence_brief: 'evidence',
          standards_scan: 'standards',
          find_partners: 'entities',
        };
        const targetPage = pageMap[action] || 'landscape';

        // Dispatch global event so other pages know to refresh
        window.dispatchEvent(new CustomEvent('ip-data-updated', {
          detail: { projectId: currentProjectId, action, status: result.status }
        }));

        if (result.status === 'processing') {
          toast.info(`${actionName} initiated in background`, {
            id: action,
            description: "You'll be notified when the briefing is ready."
          });
        } else {
          toast.success(`${actionName} completed!`, {
            id: action,
            description: `Confidence: ${(result.confidence * 100).toFixed(0)}% · ${result.execution_time_ms}ms · Saved to project`
          });
        }

        // Update lastRun with navigate target
        setLastRun(prev => ({ ...prev, targetPage }));
      } else if (result.status === 'processing') {
        // Handled above
      } else {
        toast.error(`${actionName} failed`, {
          id: action,
          description: result.results?.error || 'Unknown error'
        });
      }
    } catch (error) {
      console.error('Agent action failed:', error);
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
    { id: 'taxonomy', label: 'Generate Taxonomy', testId: 'generate-taxonomy-btn' },
    { id: 'landscape', label: 'Run Landscape Scan', testId: 'run-landscape-scan-btn' },
    { id: 'rank', label: 'Rank Top Patents/Papers', testId: 'rank-patents-btn' },
    { id: 'claim_map', label: 'Build Claim-to-Evidence Map', testId: 'build-claim-map-btn' },
    { id: 'evidence_brief', label: 'Draft AI Evidence Brief', testId: 'draft-evidence-brief-btn' },
    { id: 'fto_triage', label: 'Draft FTO Triage Pack', testId: 'draft-fto-triage-btn' },
    { id: 'prior_art', label: 'Draft Prior-Art Pack', testId: 'draft-prior-art-btn' },
    { id: 'standards_scan', label: 'Scan Standards', testId: 'scan-standards-btn' },
    { id: 'find_partners', label: 'Find Partners & Entities', testId: 'find-partners-btn' },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Project context pill */}
      {project && (
        <div className="bg-primary-light/40 border border-primary-light rounded-md px-3 py-2 text-xs text-primary font-medium">
          Context: <span className="font-bold">{project.domain}</span>
          {project.scope_keywords?.length > 0 && (
            <span className="ml-1 text-primary/70">· {project.scope_keywords.slice(0, 3).join(', ')}</span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Available Actions</h3>

        {actions.map((action) => (
          <Button
            key={action.id}
            onClick={() => handleAction(action.id, action.label)}
            disabled={loading}
            data-testid={action.testId}
            className="w-full justify-start bg-primary text-white hover:bg-primary-hover disabled:opacity-50"
          >
            {loading && activeAction === action.id ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : null}
            {action.label}
          </Button>
        ))}
      </div>

      {/* Result display */}
      {lastRun && (
        <div className="bg-primary-light/30 border border-primary-light rounded-lg p-4 space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
              <h4 className="text-sm font-semibold text-foreground">Result: {lastRun.action}</h4>
            </div>
            <Drawer>
              <DrawerTrigger asChild>
                <button className="text-primary hover:text-primary-hover" data-testid="explain-drawer-trigger">
                  <Info className="w-4 h-4" />
                </button>
              </DrawerTrigger>
              <DrawerContent>
                <DrawerHeader>
                  <DrawerTitle>Explanation & Evidence</DrawerTitle>
                </DrawerHeader>
                <div className="p-6 space-y-4">
                  <div>
                    <h5 className="text-sm font-semibold mb-2">How this works</h5>
                    <p className="text-sm text-muted-foreground">
                      The IP/Research Agent uses GPT-4o to analyze your project's domain and keywords against
                      patent databases, academic publications, and technical standards. Results are generated
                      in real-time and include source citations.
                    </p>
                  </div>
                  <div>
                    <h5 className="text-sm font-semibold mb-2">Data Sources</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Google Patents (USPTO, EPO, WIPO)</li>
                      <li>• IEEE Xplore, ACM Digital Library</li>
                      <li>• arXiv, bioRxiv preprints</li>
                      <li>• ISO/IEC/IEEE Standards</li>
                    </ul>
                  </div>
                </div>
              </DrawerContent>
            </Drawer>
          </div>

          {/* Confidence + timing */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Confidence</span>
              <span className="font-semibold text-foreground">{(lastRun.confidence * 100).toFixed(0)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-500"
                style={{ width: `${lastRun.confidence * 100}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Execution Time</span>
            <span className="font-semibold text-foreground">{(lastRun.executionMs / 1000).toFixed(1)}s</span>
          </div>

          {lastRun.text && (
            <div className="bg-white border border-border rounded-md p-3">
              <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">
                {showFullResult ? lastRun.text : lastRun.text.substring(0, 400) + (lastRun.text.length > 400 ? '...' : '')}
              </p>
              {lastRun.text.length > 400 && (
                <button
                  className="flex items-center gap-1 mt-2 text-xs font-medium text-primary hover:text-primary-hover"
                  onClick={() => setShowFullResult(!showFullResult)}
                >
                  {showFullResult ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  {showFullResult ? 'Show less' : 'Show full result'}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <button className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover" data-testid="view-sources-btn">
              <ExternalLink className="w-3 h-3" />
              View Source Citations
            </button>
            <button
              className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover"
              onClick={() => navigate(`/ip/projects/${projectId || 'proj_001'}/${lastRun?.targetPage || 'landscape'}`)}
              data-testid="view-in-landscape-btn"
            >
              View in {lastRun?.targetPage === 'entities' ? 'Entities' : lastRun?.targetPage === 'standards' ? 'Standards' : lastRun?.targetPage === 'fto' ? 'FTO' : lastRun?.targetPage === 'evidence' ? 'Evidence' : 'Landscape'} →
            </button>
          </div>
        </div>
      )}

      {/* <div className="bg-muted rounded-lg p-4">
        <p className="text-xs text-muted-foreground">
          <strong>Tip:</strong> Each agent action saves real data to your project — patents, entities, standards, FTO issues — which then appear in the corresponding sidebar pages.
        </p>
      </div> */}
    </div>
  );
};