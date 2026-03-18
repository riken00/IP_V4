import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Shield, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { CreateTaskDialog } from '@/components/ActionDialogs';
import apiService from '@/services/api';

const getRiskColor = (level) => {
  if (level <= 1) return 'bg-success-bg text-success border-success';
  if (level <= 2) return 'bg-warning-bg text-warning border-warning';
  return 'bg-danger-bg text-danger border-danger';
};

const getRiskLabel = (level) => {
  if (level <= 1) return 'Low Risk';
  if (level <= 2) return 'Medium Risk';
  return 'High Risk';
};

export const FTOTriage = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [projectLoading, setProjectLoading] = useState(true);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  // Fetch project from backend
  useEffect(() => {
    const fetchProject = async () => {
      try {
        setProjectLoading(true);
        const data = await apiService.getProject(projectId);
        setProject(data);
      } catch (err) {
        console.error('Failed to fetch project:', err);
      } finally {
        setProjectLoading(false);
      }
    };
    fetchProject();
  }, [projectId]);

  // Fetch FTO issues from backend
  const fetchIssues = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiService.getFTOIssues(projectId);
      setIssues(data);
    } catch (error) {
      console.error('Failed to fetch FTO issues:', error);
      toast.error('Failed to load FTO issues');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  // Filter issues by risk level
  const highRiskIssues = issues.filter(i => i.risk_level >= 4);
  const mediumRiskIssues = issues.filter(i => i.risk_level >= 2 && i.risk_level < 4);
  const lowRiskIssues = issues.filter(i => i.risk_level < 2);

  const getFilteredIssues = () => {
    switch (activeTab) {
      case 'high': return highRiskIssues;
      case 'medium': return mediumRiskIssues;
      case 'low': return lowRiskIssues;
      default: return issues;
    }
  };

  if (projectLoading) return (
    <div className="p-8 flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <span className="ml-3 text-muted-foreground">Loading...</span>
    </div>
  );
  if (!project) return null;

  return (
    <div className="p-8 space-y-6">
      {/* Compliance Banner */}
      <Alert className="border-warning bg-warning-bg" data-testid="fto-compliance-banner">
        <AlertTriangle className="h-4 w-4 text-warning" />
        <AlertDescription className="text-sm text-foreground">
          <strong>Important:</strong> This is a triage support tool for evidence-based risk assessment. Not legal advice.
          Escalate findings to qualified patent counsel for formal Freedom-to-Operate analysis.
        </AlertDescription>
      </Alert>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">FTO Triage Workspace</h1>
          <p className="text-sm text-muted-foreground mt-1">Identify and triage potential freedom-to-operate concerns</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            data-testid="escalate-to-counsel-btn"
            onClick={() => toast.success('Escalation request sent to patent counsel', { description: 'They will review and respond within 24 hours' })}
          >
            Escalate to Counsel
          </Button>
          <Button
            data-testid="draft-fto-pack-btn"
            className="bg-primary text-white hover:bg-primary-hover"
            onClick={() => toast.success('FTO Triage Pack draft initiated', { description: 'Compiling evidence and risk assessments...' })}
          >
            Draft FTO Triage Pack
          </Button>
        </div>
      </div>

      {/* Risk Summary */}
      <div className="grid grid-cols-4 gap-6">
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-danger-bg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-danger" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">High Risk</div>
          </div>
          <h3 className="text-3xl font-bold text-foreground">{issues.filter(i => i.risk_level >= 4).length}</h3>
        </div>

        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-warning-bg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-warning" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Medium Risk</div>
          </div>
          <h3 className="text-3xl font-bold text-foreground">{issues.filter(i => i.risk_level >= 2 && i.risk_level < 4).length}</h3>
        </div>

        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-success-bg flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-success" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Low Risk</div>
          </div>
          <h3 className="text-3xl font-bold text-foreground">{issues.filter(i => i.risk_level < 2).length}</h3>
        </div>

        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Under Review</div>
          </div>
          <h3 className="text-3xl font-bold text-foreground">{issues.filter(i => i.status === 'under_review').length}</h3>
        </div>
      </div>

      {/* FTO Issues with Tabs */}
      <div className="bg-white border border-border rounded-lg shadow-card">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="border-b border-border px-6 pt-4">
            <TabsList className="bg-transparent">
              <TabsTrigger value="all" data-testid="tab-all-issues" className="data-[state=active]:border-primary">
                All Issues ({issues.length})
              </TabsTrigger>
              <TabsTrigger value="high" data-testid="tab-high-risk" className="data-[state=active]:border-primary">
                High Risk ({highRiskIssues.length})
              </TabsTrigger>
              <TabsTrigger value="medium" data-testid="tab-medium-risk" className="data-[state=active]:border-primary">
                Medium Risk ({mediumRiskIssues.length})
              </TabsTrigger>
              <TabsTrigger value="low" data-testid="tab-low-risk" className="data-[state=active]:border-primary">
                Low Risk ({lowRiskIssues.length})
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-6">
            <TabsContent value={activeTab} className="mt-0">
              <div className="space-y-4">
                {getFilteredIssues().length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No issues in this category</p>
                ) : (
                  getFilteredIssues().map((issue) => (
                    <div key={issue.issue_id} className="border border-border rounded-lg p-6" data-testid={`fto-issue-${issue.issue_id}`}>
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`px-3 py-1 rounded-full text-xs font-semibold border ${getRiskColor(issue.risk_level)}`}>
                            {getRiskLabel(issue.risk_level)}
                          </div>
                          <h3 className="text-lg font-semibold text-foreground">Jurisdiction: {issue.jurisdiction}</h3>
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${issue.status === 'under_review' ? 'bg-warning-bg text-warning' :
                              issue.status === 'resolved' ? 'bg-success-bg text-success' :
                                'bg-muted text-muted-foreground'
                            }`}>
                            {issue.status.replace('_', ' ')}
                          </span>
                        </div>
                        <Button size="sm" variant="outline" data-testid={`edit-fto-${issue.issue_id}`}>
                          Edit
                        </Button>
                      </div>

                      {/* Patent References */}
                      <div className="mb-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Patent References</div>
                        <div className="flex flex-wrap gap-2">
                          {issue.patent_refs.map((ref, idx) => (
                            <span key={idx} className="inline-flex items-center rounded px-2 py-1 text-xs font-medium bg-primary-light text-primary">
                              {ref}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Rationale */}
                      <div className="mb-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Risk Rationale</div>
                        <p className="text-sm text-foreground">{issue.rationale}</p>
                      </div>

                      {/* Mitigation Options */}
                      <div className="mb-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Mitigation Options</div>
                        <ul className="space-y-1">
                          {issue.mitigation_options.map((option, idx) => (
                            <li key={idx} className="text-sm text-foreground flex items-start gap-2">
                              <span className="text-primary mt-1">•</span>
                              <span>{option}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Footer */}
                      <div className="flex items-center justify-between pt-4 border-t border-border">
                        <div className="text-xs text-muted-foreground">
                          <span>Owner: {issue.owner}</span>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" data-testid={`assign-task-${issue.issue_id}`}>
                            Assign Task
                          </Button>
                          <Button size="sm" className="bg-primary text-white hover:bg-primary-hover" data-testid={`create-mitigation-${issue.issue_id}`}>
                            Create Mitigation Plan
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
};