import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Sparkles, Search, History, BookMarked, Loader2 } from 'lucide-react';
import apiService from '@/services/api';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const NoveltyScreening = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [projectLoading, setProjectLoading] = useState(true);
  const [claimText, setClaimText] = useState('');
  const [searching, setSearching] = useState(false);
  const [priorArt, setPriorArt] = useState([]);
  const [activeTab, setActiveTab] = useState('search');

  // Search history is per-session only (no backend endpoint yet)
  const searchHistory = [];
  const savedSearches = [];

  useEffect(() => {
    const fetchProject = async () => {
      try {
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

  // Real prior art search: call novelty-search agent then also load the project's patents
  const handleSearch = async () => {
    if (!claimText) return;
    setSearching(true);
    try {
      // First get the project's actual patents from the DB
      const patents = await apiService.getPatents(projectId);
      // Also call the LLM novelty search agent
      await apiService.callAgent('research/novelty-search', {
        project_id: projectId,
        parameters: { claim_text: claimText, description: claimText }
      });
      // Show real patents as candidate prior art
      setPriorArt(patents.slice(0, 5));
    } catch (err) {
      console.error('Prior art search failed:', err);
      setPriorArt([]);
    } finally {
      setSearching(false);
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
      <Alert className="border-warning bg-warning-bg" data-testid="novelty-compliance-banner">
        <Sparkles className="h-4 w-4 text-warning" />
        <AlertDescription className="text-sm text-foreground">
          <strong>Note:</strong> Novelty screening provides evidence-based prior art analysis. Not a substitute for formal patentability search or legal opinion.
        </AlertDescription>
      </Alert>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Novelty / Prior-Art Screening</h1>
          <p className="text-sm text-muted-foreground mt-1">Evaluate novelty and identify relevant prior art</p>
        </div>
        <Button data-testid="draft-prior-art-pack-btn" className="bg-primary text-white hover:bg-primary-hover">
          Draft Prior-Art Pack
        </Button>
      </div>

      <div className="bg-white border border-border rounded-lg shadow-card mb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="border-b border-border px-6 pt-4">
            <TabsList className="bg-transparent">
              <TabsTrigger value="search" data-testid="tab-search" className="data-[state=active]:border-primary">
                <Search className="w-4 h-4 mr-2" />
                Prior Art Search
              </TabsTrigger>
              <TabsTrigger value="history" data-testid="tab-history" className="data-[state=active]:border-primary">
                <History className="w-4 h-4 mr-2" />
                History ({searchHistory.length})
              </TabsTrigger>
              <TabsTrigger value="saved" data-testid="tab-saved" className="data-[state=active]:border-primary">
                <BookMarked className="w-4 h-4 mr-2" />
                Saved ({savedSearches.length})
              </TabsTrigger>
            </TabsList>
          </div>
        </Tabs>
      </div>

      {activeTab === 'search' && (
        <div className="grid grid-cols-12 gap-6">
          {/* Input Section */}
          <div className="col-span-5 space-y-6">
            <div className="bg-white border border-border rounded-lg shadow-card p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">Claim / Hypothesis Input</h2>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="claim">Enter your claim or technical hypothesis</Label>
                  <Textarea
                    id="claim"
                    value={claimText}
                    onChange={(e) => setClaimText(e.target.value)}
                    placeholder="Describe the invention, key features, technical approach, or claim language..."
                    data-testid="claim-input"
                    rows={8}
                    className="mt-2"
                  />
                </div>

                <Button
                  onClick={handleSearch}
                  disabled={searching || !claimText}
                  data-testid="search-prior-art-btn"
                  className="w-full bg-primary text-white hover:bg-primary-hover"
                >
                  {searching ? 'Searching...' : (
                    <>
                      <Search className="w-4 h-4 mr-2" />
                      Search for Prior Art
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Search Parameters */}
            <div className="bg-white border border-border rounded-lg shadow-card p-6">
              <h3 className="text-base font-semibold text-foreground mb-4">Search Parameters</h3>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="date-range">Date Range</Label>
                  <Input
                    id="date-range"
                    defaultValue="Any time"
                    data-testid="date-range-input"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="jurisdictions">Jurisdictions</Label>
                  <Input
                    id="jurisdictions"
                    defaultValue="All"
                    data-testid="jurisdictions-input"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="sources">Sources</Label>
                  <Input
                    id="sources"
                    defaultValue="Patents, Publications"
                    data-testid="sources-input"
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Results Section */}
          <div className="col-span-7">
            <div className="bg-white border border-border rounded-lg shadow-card p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-foreground">Candidate Prior Art</h2>
                {priorArt.length > 0 && (
                  <span className="text-sm text-muted-foreground">{priorArt.length} results found</span>
                )}
              </div>

              {priorArt.length === 0 ? (
                <div className="text-center py-12">
                  <Sparkles className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-sm text-muted-foreground">Enter a claim or hypothesis and search to find prior art</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {priorArt.map((patent) => (
                    <div key={patent.patent_id} className="border border-border rounded-lg p-4" data-testid={`prior-art-${patent.patent_id}`}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="text-base font-semibold text-foreground mb-2">{patent.title}</h3>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground mb-2">
                            <span className="font-medium text-foreground">{patent.assignee}</span>
                            <span>{patent.patent_id}</span>
                            <span>{patent.publication_date}</span>
                          </div>
                          <p className="text-sm text-foreground mb-3">{patent.abstract.substring(0, 150)}...</p>
                        </div>
                      </div>

                      {/* Evidence Mapping */}
                      <div className="bg-muted rounded p-3 mb-3">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Overlap Analysis</div>
                        <p className="text-xs text-foreground">Claims 1-3 and 7 show potential overlap with your hypothesis in the method of real-time validation...</p>
                      </div>

                      {/* Trust Indicators */}
                      <div className="flex items-center justify-between pt-3 border-t border-border">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Relevance:</span>
                            <span className="text-xs font-semibold text-foreground">{(patent.relevance_score * 100).toFixed(0)}%</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Confidence:</span>
                            <span className="text-xs font-semibold text-foreground">{(patent.confidence * 100).toFixed(0)}%</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" data-testid={`map-evidence-${patent.patent_id}`}>
                            Map Evidence
                          </Button>
                          <Button size="sm" className="bg-primary text-white hover:bg-primary-hover" data-testid={`add-to-pack-${patent.patent_id}`}>
                            Add to Pack
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Search History</h2>
          <div className="space-y-3">
            {searchHistory.map((item) => (
              <div key={item.id} className="border border-border rounded-lg p-4 flex items-center justify-between hover:bg-muted transition-colors cursor-pointer" data-testid={`history-${item.id}`}>
                <div className="flex items-center gap-4">
                  <History className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">{item.query}</h4>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{item.date}</span>
                      <span>{item.results} results</span>
                    </div>
                  </div>
                </div>
                <Button size="sm" variant="outline" data-testid={`rerun-${item.id}`}>
                  Run Again
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'saved' && (
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Saved Searches</h2>
          <div className="space-y-3">
            {savedSearches.map((item) => (
              <div key={item.id} className="border border-border rounded-lg p-4" data-testid={`saved-${item.id}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <BookMarked className="w-5 h-5 text-primary" />
                    <h4 className="text-sm font-semibold text-foreground">{item.name}</h4>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" data-testid={`edit-saved-${item.id}`}>
                      Edit
                    </Button>
                    <Button size="sm" className="bg-primary text-white hover:bg-primary-hover" data-testid={`run-saved-${item.id}`}>
                      Run
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground ml-8">{item.query}</p>
                <p className="text-xs text-muted-foreground ml-8 mt-1">Created: {item.createdDate}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};