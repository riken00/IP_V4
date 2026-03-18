import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Users, Loader2, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import apiService from '@/services/api';

export const ScoutingPanel = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeAction, setActiveAction] = useState(null);
  const [scoutingResult, setScoutingResult] = useState(null);
  const [shortlistResult, setShortlistResult] = useState(null);
  const [showFullScouting, setShowFullScouting] = useState(false);
  const [showFullShortlist, setShowFullShortlist] = useState(false);

  // Load real project for context
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const currentProjectId = projectId || 'proj_001';
        const data = await apiService.getProject(currentProjectId);
        setProject(data);
      } catch (err) {
        console.error('Failed to load project for scouting context:', err);
      }
    };
    fetchProject();
  }, [projectId]);

  const handleFindPartners = async () => {
    setLoading(true);
    setActiveAction('find');
    setScoutingResult(null);
    toast.loading('Scouting for potential partners...', { id: 'scouting' });

    const currentProjectId = projectId || project?.project_id || 'proj_001';
    const technology = project?.domain || 'Technology';
    const objectives = project?.objectives || '';

    try {
      const result = await apiService.callAgent('scouting/find-partners', {
        project_id: currentProjectId,
        parameters: {
          technology,
          objectives,
          type: 'all'
        }
      });

      // Show the actual LLM-generated scouting guide
      const guideText =
        result.results?.scouting_guide ||
        result.results?.analysis ||
        result.results?.guide ||
        JSON.stringify(result.results);

      setScoutingResult({
        text: guideText,
        confidence: result.confidence,
        executionMs: result.execution_time_ms,
        status: result.status,
      });

      if (result.status === 'success') {
        toast.success('Partner discovery complete!', {
          id: 'scouting',
          description: `AI-generated scouting criteria ready · ${(result.confidence * 100).toFixed(0)}% confidence`
        });
      } else {
        toast.error('Scouting failed', {
          id: 'scouting',
          description: result.results?.error || 'Unknown error'
        });
      }
    } catch (error) {
      console.error('Scouting failed:', error);
      toast.error('Scouting failed', {
        id: 'scouting',
        description: error.message || 'Check your OpenAI API key configuration'
      });
    } finally {
      setLoading(false);
      setActiveAction(null);
    }
  };

  const handleGenerateShortlist = async () => {
    if (!scoutingResult) return;
    setLoading(true);
    setActiveAction('shortlist');
    setShortlistResult(null);
    toast.loading('Generating partner shortlist...', { id: 'shortlist' });

    const currentProjectId = projectId || project?.project_id || 'proj_001';
    const technology = project?.domain || 'Technology';

    try {
      // Use executive-brief to generate a concise shortlist from the scouting context
      const result = await apiService.callAgent('strategy/build-buy-partner', {
        project_id: currentProjectId,
        parameters: {
          technology,
          scouting_context: scoutingResult.text?.substring(0, 500),
          output_format: 'partner shortlist with names, types, and rationale'
        }
      });

      const shortlistText =
        result.results?.recommendation ||
        result.results?.analysis ||
        result.results?.brief ||
        JSON.stringify(result.results);

      setShortlistResult({
        text: shortlistText,
        confidence: result.confidence,
        executionMs: result.execution_time_ms,
      });

      toast.success('Partner shortlist ready!', {
        id: 'shortlist',
        description: 'AI-curated shortlist with rationale generated'
      });
    } catch (error) {
      console.error('Shortlist generation failed:', error);
      toast.error('Shortlist generation failed', {
        id: 'shortlist',
        description: error.message
      });
    } finally {
      setLoading(false);
      setActiveAction(null);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-2">
        <Users className="w-5 h-5 text-purple-600" />
        <h3 className="text-sm font-semibold text-foreground">Partner Discovery</h3>
      </div>

      {/* Project context pill */}
      {project && (
        <div className="bg-purple-50 border border-purple-200 rounded-md px-3 py-2 text-xs text-purple-700 font-medium">
          Context: <span className="font-bold">{project.domain}</span>
        </div>
      )}

      <div className="space-y-3">
        <Button
          onClick={handleFindPartners}
          disabled={loading}
          data-testid="find-partners-btn"
          className="w-full justify-start bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50"
        >
          {loading && activeAction === 'find' ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
          Find Labs/Startups/Vendors
        </Button>

        <Button
          disabled={loading || !scoutingResult}
          onClick={handleGenerateShortlist}
          data-testid="generate-shortlist-btn"
          className="w-full justify-start bg-purple-400 text-white hover:bg-purple-500 disabled:opacity-50"
        >
          {loading && activeAction === 'shortlist' ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
          Generate Partner Shortlist
        </Button>
      </div>

      {/* Scouting result */}
      {scoutingResult && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-purple-600" />
            <h4 className="text-sm font-semibold text-foreground">Scouting Criteria & Guide</h4>
          </div>
          <div className="bg-white border border-border rounded-md p-3">
            <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">
              {showFullScouting
                ? scoutingResult.text
                : scoutingResult.text?.substring(0, 400) + (scoutingResult.text?.length > 400 ? '...' : '')}
            </p>
            {scoutingResult.text?.length > 400 && (
              <button
                className="flex items-center gap-1 mt-2 text-xs font-medium text-purple-600 hover:text-purple-800"
                onClick={() => setShowFullScouting(!showFullScouting)}
              >
                {showFullScouting ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {showFullScouting ? 'Show less' : 'Show full guide'}
              </button>
            )}
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Confidence</span>
            <span className="font-semibold">{(scoutingResult.confidence * 100).toFixed(0)}%</span>
          </div>
        </div>
      )}

      {/* Shortlist result */}
      {shortlistResult && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-purple-600" />
            <h4 className="text-sm font-semibold text-foreground">Partner Shortlist</h4>
          </div>
          <div className="bg-white border border-border rounded-md p-3">
            <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">
              {showFullShortlist
                ? shortlistResult.text
                : shortlistResult.text?.substring(0, 400) + (shortlistResult.text?.length > 400 ? '...' : '')}
            </p>
            {shortlistResult.text?.length > 400 && (
              <button
                className="flex items-center gap-1 mt-2 text-xs font-medium text-purple-600 hover:text-purple-800"
                onClick={() => setShowFullShortlist(!showFullShortlist)}
              >
                {showFullShortlist ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {showFullShortlist ? 'Show less' : 'Show full shortlist'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};