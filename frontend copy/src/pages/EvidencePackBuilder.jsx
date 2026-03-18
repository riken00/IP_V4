import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, FileText, Plus, Download, MessageSquare } from 'lucide-react';
import apiService from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Create Pack Dialog
const CreatePackDialog = ({ trigger }) => {
  const [open, setOpen] = useState(false);
  const [packType, setPackType] = useState('');

  const handleCreate = () => {
    if (!packType) {
      toast.error('Please select a pack type');
      return;
    }
    toast.success('Evidence pack created!', { description: `New ${packType} pack has been initialized` });
    setOpen(false);
    setPackType('');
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
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate} className="bg-primary text-white">Create Pack</Button>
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
  const [selectedPack, setSelectedPack] = useState(null);
  const [activeTab, setActiveTab] = useState('draft');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projectData, packsData] = await Promise.all([
          apiService.getProject(projectId),
          apiService.getEvidencePacks(projectId)
        ]);
        setProject(projectData);
        setPacks(packsData);
        if (packsData.length > 0 && !selectedPack) setSelectedPack(packsData[0]);
      } catch (err) {
        console.error('Failed to fetch evidence pack data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [projectId]);

  // Filter packs by status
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
          <CreatePackDialog
            trigger={
              <Button variant="outline" data-testid="create-pack-btn">
                <Plus className="w-4 h-4 mr-2" />
                New Pack
              </Button>
            }
          />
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
                          <span className="text-sm font-medium text-foreground">{pack.type}</span>
                          <span className="text-xs text-muted-foreground">{pack.version}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {pack.sections.length} sections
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
                          <span className="text-sm font-medium text-foreground">{pack.type}</span>
                          <span className="text-xs text-muted-foreground">{pack.version}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {pack.sections.length} sections
                        </div>
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold bg-success-bg text-success mt-1">
                          Approved
                        </span>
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
                    <Input
                      value={selectedPack.type}
                      className="text-xl font-semibold mb-2"
                      data-testid="pack-title-input"
                    />
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>Version: {selectedPack.version}</span>
                      <span>Created by: {selectedPack.created_by}</span>
                      <span>Updated: {new Date(selectedPack.last_updated).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {selectedPack.approvals.length > 0 ? (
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
              </div>

              {/* Sections */}
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-foreground">Sections</h3>
                  <Button size="sm" variant="outline" data-testid="add-section-btn">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Section
                  </Button>
                </div>

                {selectedPack.sections.map((section, idx) => (
                  <div key={idx} className="border border-border rounded-lg p-4" data-testid={`section-${idx}`}>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-semibold text-foreground">{section}</h4>
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" data-testid={`edit-section-${idx}`}>
                          Edit
                        </Button>
                        <Button size="sm" variant="ghost" data-testid={`delete-section-${idx}`}>
                          Delete
                        </Button>
                      </div>
                    </div>
                    <div className="bg-muted rounded p-3 text-sm text-foreground">
                      <p>[Section content placeholder - drag/drop content here]</p>
                    </div>
                  </div>
                ))}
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
          ) : (
            <div className="bg-white border border-border rounded-lg shadow-card p-12 text-center">
              <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-sm text-muted-foreground">Select an evidence pack to edit</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};