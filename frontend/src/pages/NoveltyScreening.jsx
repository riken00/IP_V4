import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Sparkles, Search, History, BookMarked, Loader2, BookmarkPlus } from 'lucide-react';
import apiService from '@/services/api';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

export const NoveltyScreening = () => {
  const { projectId } = useParams();
  const [claimText, setClaimText] = useState('');
  const [searching, setSearching] = useState(false);
  const [draftingPack, setDraftingPack] = useState(false);
  const [priorArt, setPriorArt] = useState([]);
  const [noveltyResult, setNoveltyResult] = useState(null); // GPT analysis result
  const [activeTab, setActiveTab] = useState('search');
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchHistory = useCallback(async () => {
    try {
      setHistoryLoading(true);
      const data = await apiService.getNoveltyHistory(projectId);
      setHistory(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setHistoryLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleSearch = async () => {
    if (!claimText.trim()) return;
    setSearching(true);
    setPriorArt([]);
    setNoveltyResult(null);

    try {
      // Run novelty analysis + fetch relevant patents in parallel
      const [noveltyRes, patentsRes] = await Promise.all([
        apiService.noveltySearch(projectId, claimText),
        apiService.rankPatents(projectId, claimText, 8),
      ]);

      // Extract novelty analysis
      const analysis = noveltyRes?.results?.data || {};
      setNoveltyResult(analysis);

      // Extract ranked patents
      const patents = patentsRes?.results?.patents || [];
      setPriorArt(patents);

      // Auto-save to history
      await apiService.saveNoveltySearch(
        projectId,
        claimText.substring(0, 60) + (claimText.length > 60 ? '...' : ''),
        claimText,
        patents
      );
      fetchHistory();

      if (patents.length === 0) {
        toast.info('No prior art found for this claim.');
      } else {
        toast.success(`Found ${patents.length} candidate prior art results`);
      }
    } catch (err) {
      console.error('Prior art search failed:', err);
      toast.error('Search failed. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const handleDraftPack = async () => {
    if (!claimText.trim()) {
      toast.error('Enter a claim first before drafting a pack.');
      return;
    }
    setDraftingPack(true);
    try {
      await apiService.draftPriorArtPack(projectId, claimText);
      toast.success('Prior Art Pack drafted!', { description: 'Check Evidence Packs to view it.' });
    } catch (err) {
      toast.error('Failed to draft prior art pack');
    } finally {
      setDraftingPack(false);
    }
  };

  const handleRerun = (item) => {
    setClaimText(item.claim_text);
    setActiveTab('search');
  };

  const handleToggleSave = async (historyId) => {
    try {
      await apiService.request(`/api/novelty-history/${historyId}/save`, { method: 'PATCH' });
      fetchHistory();
      toast.success('Search bookmark updated');
    } catch {
      toast.error('Failed to update bookmark');
    }
  };

  const savedSearches = history.filter(h => h.saved);

  return (
    <div className="p-8 space-y-6">
      <Alert className="border-warning bg-warning-bg">
        <Sparkles className="h-4 w-4 text-warning" />
        <AlertDescription className="text-sm text-foreground">
          <strong>Note:</strong> Novelty screening provides evidence-based prior art analysis. Not a substitute for formal patentability search or legal opinion.
        </AlertDescription>
      </Alert>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Novelty / Prior-Art Screening</h1>
          <p className="text-sm text-muted-foreground mt-1">Evaluate novelty and identify relevant prior art</p>
        </div>
        <Button
          onClick={handleDraftPack}
          disabled={draftingPack}
          className="bg-primary text-white hover:bg-primary-hover"
        >
          {draftingPack ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          {draftingPack ? 'Drafting...' : 'Draft Prior-Art Pack'}
        </Button>
      </div>

      <div className="bg-white border border-border rounded-lg shadow-card mb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="border-b border-border px-6 pt-4">
            <TabsList className="bg-transparent">
              <TabsTrigger value="search"><Search className="w-4 h-4 mr-2" />Prior Art Search</TabsTrigger>
              <TabsTrigger value="history"><History className="w-4 h-4 mr-2" />History ({history.length})</TabsTrigger>
              <TabsTrigger value="saved"><BookMarked className="w-4 h-4 mr-2" />Saved ({savedSearches.length})</TabsTrigger>
            </TabsList>
          </div>
        </Tabs>
      </div>

      {/* ── Search Tab ── */}
      {activeTab === 'search' && (
        <div className="grid grid-cols-12 gap-6">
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
                    rows={8}
                    className="mt-2"
                  />
                </div>
                <Button
                  onClick={handleSearch}
                  disabled={searching || !claimText.trim()}
                  className="w-full bg-primary text-white hover:bg-primary-hover"
                >
                  {searching ? (
                    <><Loader2 className="w-4 h-4 animate-spin mr-2" />Searching...</>
                  ) : (
                    <><Search className="w-4 h-4 mr-2" />Search for Prior Art</>
                  )}
                </Button>
              </div>
            </div>

            {/* Novelty Score Card — shown after search */}
            {noveltyResult && (
              <div className="bg-white border border-border rounded-lg shadow-card p-6">
                <h3 className="text-base font-semibold text-foreground mb-3">Novelty Assessment</h3>
                <div className="flex items-center gap-3 mb-3">
                  <div className="text-4xl font-bold text-primary">{noveltyResult.novelty_score ?? '—'}<span className="text-lg text-muted-foreground">/10</span></div>
                  <div className="text-sm text-muted-foreground">{noveltyResult.assessment}</div>
                </div>
                {noveltyResult.blocking_areas?.length > 0 && (
                  <div className="mb-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Blocking Areas</div>
                    <div className="flex flex-wrap gap-1">
                      {noveltyResult.blocking_areas.map((area, i) => (
                        <span key={i} className="rounded px-2 py-0.5 text-xs bg-danger-bg text-danger">{area}</span>
                      ))}
                    </div>
                  </div>
                )}
                {noveltyResult.recommendations?.length > 0 && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Recommendations</div>
                    <ul className="space-y-1">
                      {noveltyResult.recommendations.map((r, i) => (
                        <li key={i} className="text-xs text-foreground flex gap-2"><span className="text-primary">•</span>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Search Parameters */}
            <div className="bg-white border border-border rounded-lg shadow-card p-6">
              <h3 className="text-base font-semibold text-foreground mb-4">Search Parameters</h3>
              <div className="space-y-3">
                <div><Label>Date Range</Label><Input defaultValue="Any time" className="mt-1" /></div>
                <div><Label>Jurisdictions</Label><Input defaultValue="All" className="mt-1" /></div>
                <div><Label>Sources</Label><Input defaultValue="Patents, Publications" className="mt-1" /></div>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="col-span-7">
            <div className="bg-white border border-border rounded-lg shadow-card p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-foreground">Candidate Prior Art</h2>
                {priorArt.length > 0 && <span className="text-sm text-muted-foreground">{priorArt.length} results found</span>}
              </div>

              {searching ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">Searching for prior art...</p>
                </div>
              ) : priorArt.length === 0 ? (
                <div className="text-center py-12">
                  <Sparkles className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-sm text-muted-foreground">Enter a claim and search to find prior art</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {priorArt.map((patent) => (
                    <div key={patent.patent_id} className="border border-border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="text-base font-semibold text-foreground mb-2">{patent.title}</h3>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground mb-2">
                            <span className="font-medium text-foreground">{patent.assignee}</span>
                            <span>{patent.patent_id}</span>
                            <span>{patent.publication_date}</span>
                          </div>
                          <p className="text-sm text-foreground mb-3">{patent.abstract?.substring(0, 200)}...</p>
                        </div>
                      </div>

                      {patent.ranking_reason && (
                        <div className="bg-muted rounded p-3 mb-3">
                          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Overlap Analysis</div>
                          <p className="text-xs text-foreground">{patent.ranking_reason}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-3 border-t border-border">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Relevance:</span>
                            <span className="text-xs font-semibold text-foreground">{((patent.relevance_score ?? 0) * 100).toFixed(0)}%</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Confidence:</span>
                            <span className="text-xs font-semibold text-foreground">{((patent.confidence ?? 0) * 100).toFixed(0)}%</span>
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${patent.novelty_flag ? 'bg-warning-bg text-warning' : 'bg-success-bg text-success'}`}>
                            {patent.novelty_flag ? 'Novel Risk' : 'Low Risk'}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => window.open(patent.link, '_blank')}>
                            View Patent
                          </Button>
                          <Button size="sm" className="bg-primary text-white hover:bg-primary-hover"
                            onClick={() => toast.success('Added to pack', { description: patent.title })}>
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

      {/* ── History Tab ── */}
      {activeTab === 'history' && (
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Search History</h2>
          {historyLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : history.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No search history yet.</p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div key={item.history_id} className="border border-border rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <History className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">{item.name || item.claim_text.substring(0, 60)}</h4>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{new Date(item.created_at).toLocaleDateString()}</span>
                        <span>{item.results?.length ?? 0} results</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleToggleSave(item.history_id)}>
                      <BookmarkPlus className="w-3 h-3 mr-1" />
                      {item.saved ? 'Unsave' : 'Save'}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleRerun(item)}>
                      Run Again
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Saved Tab ── */}
      {activeTab === 'saved' && (
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Saved Searches</h2>
          {savedSearches.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No saved searches yet. Bookmark a search from History.</p>
          ) : (
            <div className="space-y-3">
              {savedSearches.map((item) => (
                <div key={item.history_id} className="border border-border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <BookMarked className="w-5 h-5 text-primary" />
                      <h4 className="text-sm font-semibold text-foreground">{item.name}</h4>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleToggleSave(item.history_id)}>Remove</Button>
                      <Button size="sm" className="bg-primary text-white hover:bg-primary-hover" onClick={() => handleRerun(item)}>Run</Button>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground ml-8">{item.claim_text.substring(0, 120)}...</p>
                  <p className="text-xs text-muted-foreground ml-8 mt-1">Saved: {new Date(item.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};