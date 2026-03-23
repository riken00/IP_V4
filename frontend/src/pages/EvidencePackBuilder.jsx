import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, FileText, Plus, Download, MessageSquare, Sparkles, Clock, CheckCircle2, ChevronRight } from 'lucide-react';
import apiService from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Create Pack Dialog
const CreatePackDialog = ({ trigger, projectId, onCreated }) => {
  const [open, setOpen] = useState(false);
  const [packType, setPackType] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!packType) {
      toast.error('Please select a pack type');
      return;
    }

    setIsCreating(true);
    try {
      const newPack = await apiService.createEvidencePack({
        project_ids: projectId,
        type: packType,
        sections: [
          "Executive Summary",
          "Technical Context"
        ],
        version: "v1.0",
        created_by: "User",
        summary: "Manually created evidence pack shell.",
        content: "Draft content block...",
        approvals: []
      });

      toast.success('Evidence pack created!', { description: `New ${packType} pack has been initialized` });
      if (onCreated) onCreated(newPack);
      setOpen(false);
      setPackType('');
    } catch (err) {
      toast.error('Failed to create evidence pack');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Evidence Pack</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Pack Type</Label>
            <Select value={packType} onValueChange={setPackType}>
              <SelectTrigger>
                <SelectValue placeholder="Select pack type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Landscape">Landscape Analysis</SelectItem>
                <SelectItem value="FTO_Triage">FTO Triage</SelectItem>
                <SelectItem value="Prior_Art">Prior Art</SelectItem>
                <SelectItem value="Novelty">Novelty Assessment</SelectItem>
                <SelectItem value="Standards">Standards Brief</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isCreating}>Cancel</Button>
          <Button onClick={handleCreate} className="bg-primary text-white" disabled={isCreating}>
            {isCreating ? 'Creating...' : 'Create Pack'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const EvidencePackBuilder = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [packs, setPacks] = useState([]);
  const [briefs, setBriefs] = useState([]);
  const [selectedPack, setSelectedPack] = useState(null);
  const [selectedBrief, setSelectedBrief] = useState(null);
  const [activeTab, setActiveTab] = useState('draft');
  const [isGeneratingBrief, setIsGeneratingBrief] = useState(false);
  const [pollingBriefId, setPollingBriefId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projectData, packsData, briefsData] = await Promise.all([
          apiService.getProject(projectId),
          apiService.getEvidencePacks(projectId),
          apiService.getBriefs(projectId)
        ]);
        setProject(projectData);
        setPacks(packsData);
        setBriefs(briefsData);

        // Auto-poll if any brief is processing
        const processingBrief = briefsData.find(b => b.status === 'processing');
        if (processingBrief) {
          setPollingBriefId(processingBrief.brief_id);
        }

        if (packsData.length > 0 && !selectedPack) setSelectedPack(packsData[0]);
      } catch (err) {
        console.error('Failed to fetch evidence pack data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [projectId]);

  // Polling for processing briefs
  useEffect(() => {
    let interval;
    if (pollingBriefId) {
      interval = setInterval(async () => {
        try {
          const brief = await apiService.getBriefDetails(pollingBriefId);
          if (brief.status === 'complete') {
            setBriefs(prev => prev.map(b => b.brief_id === pollingBriefId ? brief : b));
            setSelectedBrief(brief);
            setPollingBriefId(null);
            toast.success('AI Briefing generated!');
          } else if (brief.status === 'failed') {
            setPollingBriefId(null);
            toast.error('AI Briefing generation failed');
          }
        } catch (err) {
          console.error('Polling failed:', err);
          setPollingBriefId(null);
        }
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [pollingBriefId]);

  // Sync with Agent Panel actions
  useEffect(() => {
    const handleUpdate = (e) => {
      apiService.getEvidencePacks(projectId).then(setPacks);
      apiService.getBriefs(projectId).then(data => {
        setBriefs(data);
        // If the update was a new brief, start polling
        if (e.detail?.status === 'processing' && e.detail?.action === 'evidence_brief') {
          // The new brief should be in the 'data' we just fetched
          const newBrief = data.find(b => b.status === 'processing');
          if (newBrief) setPollingBriefId(newBrief.brief_id);
        }
      });
    };
    window.addEventListener('ip-data-updated', handleUpdate);
    return () => window.removeEventListener('ip-data-updated', handleUpdate);
  }, [projectId]);

  const handleGenerateBrief = async () => {
    setIsGeneratingBrief(true);
    toast.loading('AI is analyzing evidence and drafting briefing...', { id: 'gen-brief' });
    try {
      const result = await apiService.generateEvidenceBrief(projectId);
      const briefId = result.results.brief_id;

      // Add a placeholder brief
      const newBrief = {
        brief_id: briefId,
        title: `Brief: ${project.name} - ${new Date().strftime ? new Date().strftime('%b %d') : new Date().toLocaleDateString()}`,
        status: 'processing',
        created_at: new Date().toISOString()
      };
      setBriefs(prev => [newBrief, ...prev]);
      setPollingBriefId(briefId);
      setActiveTab('briefs');
      toast.dismiss('gen-brief');
    } catch (err) {
      console.error('Failed to generate brief:', err);
      toast.error('Failed to initiate AI briefing', { id: 'gen-brief' });
    } finally {
      setIsGeneratingBrief(false);
    }
  };

  // Delete Pack
  const handleDeletePack = async (packId) => {
    if (!window.confirm('Are you sure you want to delete this evidence pack?')) return;
    try {
      await apiService.deleteEvidencePack(packId);
      toast.success('Evidence pack deleted');
      setPacks(prev => prev.filter(p => p.pack_id !== packId));
      if (selectedPack?.pack_id === packId) setSelectedPack(null);
    } catch (err) {
      toast.error('Failed to delete evidence pack');
    }
  };

  const draftPacks = packs.filter(p => p.approvals?.length === 0);
  const approvedPacks = packs.filter(p => p.approvals?.length > 0);

  if (loading) return (
    <div className="p-8 flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <span className="ml-3 text-muted-foreground">Loading...</span>
    </div>
  );
  if (!project) return null;

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Evidence Pack Builder</h1>
          <p className="text-sm text-muted-foreground mt-1">Create and manage IP evidence artifacts</p>
        </div>
        <div className="flex gap-2">
          {selectedPack && (
            <Button
              variant="outline"
              className="text-destructive hover:bg-destructive hover:text-white"
              onClick={() => handleDeletePack(selectedPack.pack_id)}
            >
              Delete Pack
            </Button>
          )}
          <CreatePackDialog
            projectId={projectId}
            onCreated={(newPack) => {
              setPacks(prev => [newPack, ...prev]);
              setSelectedPack(newPack);
              setActiveTab('draft');
            }}
            trigger={
              <Button variant="outline" data-testid="create-pack-btn">
                <Plus className="w-4 h-4 mr-2" />
                New Pack
              </Button>
            }
          />
          <Button
            onClick={() => window.dispatchEvent(new CustomEvent('open-agent-panel'))}
            className="bg-accent text-white hover:bg-accent/90"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Generate AI Brief
          </Button>
          <Button
            data-testid="export-pack-btn"
            className="bg-primary text-white hover:bg-primary-hover"
            onClick={() => toast.success('Export initiated!', { description: 'Preparing PDF export...' })}
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Pack List with Tabs */}
        <div className="col-span-3">
          <div className="bg-white border border-border rounded-lg shadow-card p-4">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="w-full mb-4">
                <TabsTrigger value="draft" data-testid="tab-draft" className="flex-1">
                  Draft ({draftPacks.length})
                </TabsTrigger>
                <TabsTrigger value="approved" data-testid="tab-approved" className="flex-1">
                  Approved ({approvedPacks.length})
                </TabsTrigger>
                <TabsTrigger value="briefs" data-testid="tab-briefs" className="flex-1">
                  AI Briefs ({briefs.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="draft" className="mt-0">
                <div className="space-y-2">
                  {draftPacks.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No draft packs</p>
                  ) : (
                    draftPacks.map((pack) => (
                      <button
                        key={pack.pack_id}
                        onClick={() => setSelectedPack(pack)}
                        data-testid={`select-pack-${pack.pack_id}`}
                        className={`w-full text-left p-3 rounded-lg transition-colors ${selectedPack?.pack_id === pack.pack_id
                          ? 'bg-primary-light border border-primary'
                          : 'border border-border hover:bg-muted'
                          }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-foreground">{pack.type.replace('_', ' ')}</span>
                          <span className="text-xs text-muted-foreground">{pack.version}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {pack.sections?.length || 0} sections
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </TabsContent>

              <TabsContent value="approved" className="mt-0">
                <div className="space-y-2">
                  {approvedPacks.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No approved packs</p>
                  ) : (
                    approvedPacks.map((pack) => (
                      <button
                        key={pack.pack_id}
                        onClick={() => setSelectedPack(pack)}
                        data-testid={`select-pack-${pack.pack_id}`}
                        className={`w-full text-left p-3 rounded-lg transition-colors ${selectedPack?.pack_id === pack.pack_id
                          ? 'bg-primary-light border border-primary'
                          : 'border border-border hover:bg-muted'
                          }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-foreground">{pack.type.replace('_', ' ')}</span>
                          <span className="text-xs text-muted-foreground">{pack.version}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {pack.sections?.length || 0} sections
                        </div>
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold bg-success-bg text-success mt-1">
                          Approved
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </TabsContent>

              <TabsContent value="briefs" className="mt-0">
                <div className="space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">Recent Briefings</div>
                  {briefs.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No AI briefings yet</p>
                  ) : (
                    briefs.map((brief) => (
                      <button
                        key={brief.brief_id}
                        onClick={() => {
                          setSelectedBrief(brief);
                          setSelectedPack(null);
                        }}
                        className={`w-full text-left p-3 rounded-lg transition-colors ${selectedBrief?.brief_id === brief.brief_id
                          ? 'bg-accent/10 border border-accent/30'
                          : 'border border-border hover:bg-muted'
                          }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[13px] font-semibold text-foreground truncate mr-2">{brief.title}</span>
                          {brief.status === 'processing' ? (
                            <Clock className="w-3 h-3 text-accent animate-pulse" />
                          ) : (
                            <ChevronRight className="w-3 h-3 text-muted-foreground" />
                          )}
                        </div>
                        <div className="text-[10px] text-muted-foreground flex items-center justify-between">
                          <span>{new Date(brief.created_at).toLocaleDateString()}</span>
                          <span className={brief.status === 'complete' ? 'text-success' : 'text-accent'}>
                            {brief.status.toUpperCase()}
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Pack Editor */}
        <div className="col-span-9">
          {selectedPack ? (
            <div className="bg-white border border-border rounded-lg shadow-card">
              {/* Pack Header */}
              <div className="border-b border-border p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h2 className="text-xl font-semibold mb-2">{selectedPack.type.replace('_', ' ')}</h2>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>Version: {selectedPack.version}</span>
                      <span>Created by: {selectedPack.created_by}</span>
                      <span>Updated: {new Date(selectedPack.last_updated).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {selectedPack.approvals?.length > 0 ? (
                      <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-success-bg text-success">
                        Approved
                      </span>
                    ) : (
                      <Button size="sm" variant="outline" data-testid="request-approval-btn">
                        Request Approval
                      </Button>
                    )}
                  </div>
                </div>
                {selectedPack.summary && (
                  <p className="text-sm text-foreground italic border-l-2 border-primary-light pl-4 py-1 bg-muted/50 rounded-r">
                    {selectedPack.summary}
                  </p>
                )}
              </div>

              {/* Sections */}
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-semibold text-foreground">Detailed Analysis</h3>
                  <Button size="sm" variant="outline" data-testid="add-section-btn">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Section
                  </Button>
                </div>

                {(selectedPack.sections || []).map((section, idx) => (
                  <div key={idx} className="border border-border rounded-lg p-3 bg-muted/30" data-testid={`section-${idx}`}>
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-foreground uppercase tracking-tight">{section}</h4>
                    </div>
                  </div>
                ))}

                <div className="mt-6 border-t border-border pt-6">
                  <h3 className="text-base font-semibold text-foreground mb-4">Detailed Content</h3>
                  <div className="bg-muted rounded-lg p-6 text-sm text-foreground leading-relaxed whitespace-pre-wrap font-mono border border-border">
                    {selectedPack.content || "No content available."}
                  </div>
                </div>
              </div>

              {/* Comments */}
              <div className="border-t border-border p-6">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="w-4 h-4 text-muted-foreground" />
                  <h3 className="text-base font-semibold text-foreground">Comments & Review</h3>
                </div>
                {/* <div className="space-y-3">
                  <div className="border border-border rounded-lg p-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-light flex items-center justify-center text-xs font-semibold text-primary">
                        SC
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-foreground">Sarah Chen</span>
                          <span className="text-xs text-muted-foreground">2 days ago</span>
                        </div>
                        <p className="text-sm text-foreground">Please add more detail to the whitespace analysis section.</p>
                      </div>
                    </div>
                  </div>
                </div> */}
                <div className="mt-4">
                  <Input placeholder="Add a comment..." data-testid="add-comment-input" />
                </div>
              </div>
            </div>
          ) : selectedBrief ? (
            /* Premium Briefing View (Matches Image 2) */
            <div className="bg-white border border-border rounded-lg shadow-premium overflow-hidden">
              <div className="p-6 border-b border-border bg-[#fcfdfe]">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-[#172b4d]">{selectedBrief.title}</h2>
                    <span className="bg-[#e2e8f0] text-[#475569] text-[10px] font-bold px-1.5 py-0.5 rounded">DRAFT</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground font-medium">
                    LAST UPDATE {new Date(selectedBrief.updated_at || selectedBrief.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>

              {selectedBrief.status === 'processing' ? (
                <div className="p-12 text-center space-y-4">
                  <Loader2 className="w-10 h-10 animate-spin text-accent mx-auto" />
                  <p className="text-muted-foreground animate-pulse font-medium">Analyst Agent is compiling evidence...</p>
                </div>
              ) : selectedBrief.status === 'failed' ? (
                <div className="p-12 text-center text-danger">
                  <p>Failed to generate briefing. Please try again.</p>
                </div>
              ) : (
                <div className="p-8 space-y-8 max-w-4xl mx-auto">
                  {/* Executive Snapshot */}
                  <section className="space-y-3">
                    <h3 className="text-[14px] font-bold text-[#172b4d] uppercase tracking-wide">Executive Snapshot</h3>
                    <div className="bg-[#f0f7ff] border border-[#cce3ff] rounded-xl p-6 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1 h-full bg-[#1e40af]" />
                      <p className="text-[#1e3a8a] text-[15px] leading-relaxed font-medium">
                        {selectedBrief.result?.executive_snapshot}
                      </p>
                    </div>
                  </section>

                  {/* Strategic Signal Analysis */}
                  <section className="space-y-4">
                    <h3 className="text-[14px] font-bold text-[#172b4d] uppercase tracking-wide">Strategic Signal Analysis</h3>
                    <div className="space-y-4">
                      {selectedBrief.result?.strategic_signals?.map((signal, idx) => (
                        <div key={idx} className="bg-white border border-[#e2e8f0] rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                          <h4 className="text-[16px] font-bold text-[#0f172a] mb-3 flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-[#1e40af]" />
                            {signal.title}
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1.5">
                              <div className="text-[11px] font-bold text-[#64748b] uppercase tracking-wider">Evidence</div>
                              <p className="text-[13px] text-[#334155] leading-relaxed">{signal.evidence}</p>
                            </div>
                            <div className="space-y-1.5">
                              <div className="text-[11px] font-bold text-[#64748b] uppercase tracking-wider">Impact</div>
                              <p className="text-[13px] text-[#334155] leading-relaxed font-medium">{signal.impact}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Conclusion */}
                  {selectedBrief.result?.conclusion && (
                    <section className="pt-4 border-t border-[#e2e8f0]">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-success mt-0.5" />
                        <div>
                          <h3 className="text-[14px] font-bold text-[#172b4d] mb-1">Conclusion</h3>
                          <p className="text-[13px] text-[#475569] leading-relaxed">
                            {selectedBrief.result.conclusion}
                          </p>
                        </div>
                      </div>
                    </section>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-border rounded-lg shadow-card p-12 text-center">
              <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-sm text-muted-foreground">Select an evidence pack or AI brief to view</p>
            </div>
          )}
        </div>
      </div>
    </div >
  );
};