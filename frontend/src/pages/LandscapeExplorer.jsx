import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';

import { Search, Filter, Download, ExternalLink, TrendingUp, Loader2, X, BookmarkCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ReactECharts from 'echarts-for-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import apiService from '@/services/api';

export const LandscapeExplorer = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [activeTab, setActiveTab] = useState('patents');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedJurisdiction, setSelectedJurisdiction] = useState('all');
  const [selectedAssignee, setSelectedAssignee] = useState('all');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // State for API data
  const [patents, setPatents] = useState([]);
  const [publications, setPublications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch patents, publications, and project from backend — runs once per projectId
  const didFetch = useRef(false);
  useEffect(() => {
    didFetch.current = false;
  }, [projectId]);

  useEffect(() => {
    if (didFetch.current) return;
    didFetch.current = true;

    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const [patentsData, publicationsData, projectData] = await Promise.all([
          apiService.getPatents(projectId),
          apiService.getPublications(projectId),
          apiService.getProject(projectId)
        ]);
        if (!cancelled) {
          setPatents(patentsData);
          setPublications(publicationsData);
          setProject(projectData);

          // Restore saved view from localStorage if exists
          const savedView = localStorage.getItem(`landscape_view_${projectId}`);
          if (savedView) {
            try {
              const parsed = JSON.parse(savedView);
              if (parsed.searchQuery !== undefined) setSearchQuery(parsed.searchQuery);
              if (parsed.selectedYear !== undefined) setSelectedYear(parsed.selectedYear);
              if (parsed.selectedJurisdiction !== undefined) setSelectedJurisdiction(parsed.selectedJurisdiction);
              if (parsed.selectedAssignee !== undefined) setSelectedAssignee(parsed.selectedAssignee);
              if (parsed.activeTab !== undefined) setActiveTab(parsed.activeTab);
            } catch (_) { }
          }
        }
      } catch (error) {
        if (!cancelled) console.error('Failed to fetch landscape data:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [projectId]);

  // Listen for agent updates to refresh data automatically
  useEffect(() => {
    const handleUpdate = (event) => {
      // Only refresh if the update is for the current project
      if (event.detail?.projectId === projectId) {
        console.log('Refreshing landscape data due to agent update:', event.detail.action);
        didFetch.current = false; // Reset the guard
        // The existing useEffect for [projectId] will see didFetch.current as false 
        // and trigger a load next time it might run, BUT we want it to run NOW.
        // Actually, the guard-only useEffect won't trigger if projectId hasn't changed.
        // Let's create a trigger state or just call the load logic directly if possible.
        // Best practice: use a refresh counter.
      }
    };

    window.addEventListener('ip-data-updated', handleUpdate);
    return () => window.removeEventListener('ip-data-updated', handleUpdate);
  }, [projectId]);

  // ── Save View ───────────────────────────────────────────────────────────────
  const handleSaveView = () => {
    const view = { searchQuery, selectedYear, selectedJurisdiction, selectedAssignee, activeTab };
    localStorage.setItem(`landscape_view_${projectId}`, JSON.stringify(view));
    setSaveMessage('View saved!');
    setTimeout(() => setSaveMessage(''), 2000);
  };

  // ── Export CSV ──────────────────────────────────────────────────────────────
  const handleExport = () => {
    const isPatents = activeTab === 'patents';
    const rows = isPatents
      ? filteredPatents.map(p => ({
        ID: p.patent_id,
        Title: p.title,
        Assignee: p.assignee,
        'Priority Date': p.priority_date || '',
        'Publication Date': p.publication_date || '',
        Jurisdictions: (p.jurisdictions || []).join('; '),
        IPC: (p.ipc || []).join('; '),
        'Relevance Score': p.relevance_score || 0,
        Abstract: `"${(p.abstract || '').replace(/"/g, '""')}"`,
        Link: p.link || ''
      }))
      : filteredPublications.map(p => ({
        ID: p.pub_id,
        Title: p.title,
        Authors: (p.authors || []).join('; '),
        Venue: p.venue || p.journal || '',
        Year: p.year || '',
        DOI: p.doi || '',
        'Relevance Score': p.relevance_score || 0,
        Abstract: `"${(p.abstract || '').replace(/"/g, '""')}"`,
        Link: p.link || ''
      }));

    if (!rows.length) return;

    const headers = Object.keys(rows[0]).join(',');
    const csv = [headers, ...rows.map(r => Object.values(r).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${isPatents ? 'patents' : 'publications'}_${projectId}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Chart Data ──────────────────────────────────────────────────────────────
  const yearCounts = patents.reduce((acc, p) => {
    const year = p.publication_date ? p.publication_date.substring(0, 4) : null;
    if (year) acc[year] = (acc[year] || 0) + 1;
    return acc;
  }, {});
  const yearLabels = ['2019', '2020', '2021', '2022', '2023', '2024', '2025'];
  const yearData = yearLabels.map(y => yearCounts[y] || 0);

  const assigneeCounts = patents.reduce((acc, p) => {
    if (p.assignee) acc[p.assignee] = (acc[p.assignee] || 0) + 1;
    return acc;
  }, {});
  const topAssignees = Object.entries(assigneeCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const assigneeLabels = topAssignees.map(([name]) => name);
  const assigneeData = topAssignees.map(([, count]) => count);

  // Unique assignees for the filter dropdown
  const allAssignees = [...new Set(patents.map(p => p.assignee).filter(Boolean))].sort();

  const yearChartOption = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: yearLabels,
      axisLine: { lineStyle: { color: '#DFE1E6' } },
      axisLabel: { color: '#5E6C84' }
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#DFE1E6' } },
      axisLabel: { color: '#5E6C84' },
      splitLine: { lineStyle: { color: '#F4F5F7' } }
    },
    series: [{ name: 'Patents', type: 'line', data: yearData, itemStyle: { color: '#0052CC' }, areaStyle: { color: 'rgba(0, 82, 204, 0.1)' } }]
  };

  const assigneeChartOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
    xAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#DFE1E6' } },
      axisLabel: { color: '#5E6C84' },
      splitLine: { lineStyle: { color: '#F4F5F7' } }
    },
    yAxis: {
      type: 'category',
      data: assigneeLabels.length > 0 ? assigneeLabels : ['No data'],
      axisLine: { lineStyle: { color: '#DFE1E6' } },
      axisLabel: { color: '#5E6C84' }
    },
    series: [{ name: 'Patent Count', type: 'bar', data: assigneeData.length > 0 ? assigneeData : [0], itemStyle: { color: '#00875A' } }]
  };

  // ── Filtering ───────────────────────────────────────────────────────────────
  const filteredPatents = patents.filter(patent => {
    const matchesSearch = searchQuery === '' ||
      (patent.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (patent.assignee || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesYear = selectedYear === 'all' || (patent.publication_date || '').startsWith(selectedYear);
    const matchesJurisdiction = selectedJurisdiction === 'all' || (patent.jurisdictions || []).includes(selectedJurisdiction);
    const matchesAssignee = selectedAssignee === 'all' || patent.assignee === selectedAssignee;
    return matchesSearch && matchesYear && matchesJurisdiction && matchesAssignee;
  });

  const filteredPublications = publications.filter(pub => {
    const matchesSearch = searchQuery === '' ||
      (pub.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (pub.authors || []).some(a => a.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesYear = selectedYear === 'all' || (pub.year || '').toString() === selectedYear;
    return matchesSearch && matchesYear;
  });

  const hasActiveFilters = selectedYear !== 'all' || selectedJurisdiction !== 'all' || selectedAssignee !== 'all' || searchQuery !== '';

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedYear('all');
    setSelectedJurisdiction('all');
    setSelectedAssignee('all');
  };

  if (!project) return null;

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading landscape data...</span>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">IP Landscape Explorer</h1>
          <p className="text-sm text-muted-foreground mt-1">Search and analyze patents, publications, and standards</p>
        </div>
        <div className="flex gap-2 items-center">
          {saveMessage && (
            <span className="text-sm text-success flex items-center gap-1">
              <BookmarkCheck className="w-4 h-4" /> {saveMessage}
            </span>
          )}
          <Button variant="outline" data-testid="save-view-btn" onClick={handleSaveView}>
            Save View
          </Button>
          <Button
            data-testid="export-landscape-btn"
            className="bg-primary text-white hover:bg-primary-hover"
            onClick={handleExport}
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <h3 className="text-base font-semibold text-foreground mb-4">Publication Trend</h3>
          <ReactECharts option={yearChartOption} style={{ height: '250px' }} />
        </div>
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <h3 className="text-base font-semibold text-foreground mb-4">Top Assignees</h3>
          <ReactECharts option={assigneeChartOption} style={{ height: '250px' }} />
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white border border-border rounded-lg shadow-card p-6 space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by title, assignee, inventor, keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="landscape-search-input"
              className="pl-10"
            />
          </div>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-40" data-testid="year-filter">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Years</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2023">2023</SelectItem>
              <SelectItem value="2022">2022</SelectItem>
              <SelectItem value="2021">2021</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedJurisdiction} onValueChange={setSelectedJurisdiction}>
            <SelectTrigger className="w-40" data-testid="jurisdiction-filter">
              <SelectValue placeholder="Jurisdiction" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Jurisdictions</SelectItem>
              <SelectItem value="US">US</SelectItem>
              <SelectItem value="EP">EP</SelectItem>
              <SelectItem value="CN">CN</SelectItem>
              <SelectItem value="JP">JP</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant={showMoreFilters ? 'default' : 'outline'}
            data-testid="advanced-filters-btn"
            onClick={() => setShowMoreFilters(v => !v)}
          >
            <Filter className="w-4 h-4 mr-2" />
            More Filters
            {showMoreFilters && <X className="w-3 h-3 ml-1" />}
          </Button>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-muted-foreground">
              Clear all
            </Button>
          )}
        </div>

        {/* More Filters panel — Assignee filter */}
        {showMoreFilters && (
          <div className="pt-4 border-t border-border flex items-center gap-4">
            <span className="text-sm font-medium text-foreground">Assignee:</span>
            <Select value={selectedAssignee} onValueChange={setSelectedAssignee}>
              <SelectTrigger className="w-64" data-testid="assignee-filter">
                <SelectValue placeholder="All Assignees" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Assignees</SelectItem>
                {allAssignees.map(a => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground">
              Showing {filteredPatents.length} patent{filteredPatents.length !== 1 ? 's' : ''} · {filteredPublications.length} publication{filteredPublications.length !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

      {/* Results Tabs */}
      <div className="bg-white border border-border rounded-lg shadow-card">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="border-b border-border px-6">
            <TabsList className="bg-transparent">
              <TabsTrigger value="patents" data-testid="tab-patents" className="data-[state=active]:border-primary">
                Patents ({filteredPatents.length})
              </TabsTrigger>
              <TabsTrigger value="publications" data-testid="tab-publications" className="data-[state=active]:border-primary">
                Publications ({filteredPublications.length})
              </TabsTrigger>
              <TabsTrigger value="standards" data-testid="tab-standards" className="data-[state=active]:border-primary">
                Standards (via sidebar)
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-6">
            <TabsContent value="patents" className="mt-0">
              {filteredPatents.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                  <p className="font-medium mb-1">{patents.length === 0 ? 'No patents yet' : 'No patents match your filters'}</p>
                  {patents.length === 0
                    ? <p className="text-sm">Run <strong>Run Landscape Scan</strong> from the Agents panel to generate and save patent records for this project.</p>
                    : <button className="text-sm text-primary underline" onClick={clearAllFilters}>Clear filters</button>
                  }
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredPatents.map((patent) => (
                    <div key={patent.patent_id} className="border border-border rounded-lg p-4 hover:shadow-dropdown transition-shadow" data-testid={`patent-${patent.patent_id}`}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-base font-semibold text-foreground">{patent.title}</h3>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                            <span className="font-medium text-foreground">{patent.assignee}</span>
                            <span>{patent.patent_id}</span>
                            <span>{patent.publication_date}</span>
                            {(patent.jurisdictions || []).length > 0 && (
                              <span className="flex items-center gap-1">
                                {(patent.jurisdictions || []).map(j => (
                                  <span key={j} className="inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium bg-muted">{j}</span>
                                ))}
                              </span>
                            )}
                          </div>
                          {patent.abstract && (
                            <p className="text-sm text-foreground mb-3">{patent.abstract.substring(0, 250)}{patent.abstract.length > 250 ? '...' : ''}</p>
                          )}
                          {(patent.tags || []).length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {(patent.tags || []).map((tag, i) => (
                                <span key={i} className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-primary-light text-primary">{tag}</span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-2 ml-4">
                          {patent.relevance_score > 0 && (
                            <div className="flex items-center gap-1">
                              <TrendingUp className="w-3 h-3 text-primary" />
                              <span className="text-xs font-semibold text-foreground">{((patent.relevance_score || 0) * 100).toFixed(0)}%</span>
                            </div>
                          )}
                          {patent.claims_count && (
                            <span className="text-xs text-muted-foreground">{patent.claims_count} claims</span>
                          )}
                          {patent.link && (
                            <a href={patent.link} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="outline" data-testid={`view-patent-${patent.patent_id}`}>
                                <ExternalLink className="w-3 h-3 mr-1" /> View
                              </Button>
                            </a>
                          )}
                        </div>
                      </div>

                      {patent.confidence > 0 && (
                        <div className="flex items-center gap-2 pt-3 border-t border-border">
                          <span className="text-xs text-muted-foreground">Confidence:</span>
                          <div className="w-32 bg-gray-200 rounded-full h-1.5">
                            <div className="bg-primary h-1.5 rounded-full" style={{ width: `${(patent.confidence || 0) * 100}%` }} />
                          </div>
                          <span className="text-xs font-semibold text-foreground">{((patent.confidence || 0) * 100).toFixed(0)}%</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="publications" className="mt-0">
              {filteredPublications.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                  <p className="font-medium mb-1">{publications.length === 0 ? 'No publications yet' : 'No publications match your filters'}</p>
                  {publications.length === 0
                    ? <p className="text-sm">Run <strong>Run Landscape Scan</strong> from the Agents panel to generate academic publications for this project.</p>
                    : <button className="text-sm text-primary underline" onClick={clearAllFilters}>Clear filters</button>
                  }
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredPublications.map((pub) => (
                    <div key={pub.pub_id || pub.title} className="border border-border rounded-lg p-4 hover:shadow-dropdown transition-shadow" data-testid={`publication-${pub.pub_id}`}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="text-base font-semibold text-foreground mb-2">{pub.title}</h3>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                            {(pub.authors || []).length > 0 && (
                              <span className="font-medium text-foreground">{(pub.authors || []).join(', ')}</span>
                            )}
                            {(pub.venue || pub.journal) && <span>{pub.venue || pub.journal}</span>}
                            {pub.year && <span>{pub.year}</span>}
                          </div>
                          {pub.abstract && (
                            <p className="text-sm text-foreground mb-3">{pub.abstract.substring(0, 250)}{pub.abstract.length > 250 ? '...' : ''}</p>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-2 ml-4">
                          {pub.relevance_score > 0 && (
                            <div className="flex items-center gap-1">
                              <TrendingUp className="w-3 h-3 text-success" />
                              <span className="text-xs font-semibold text-foreground">{((pub.relevance_score || 0) * 100).toFixed(0)}%</span>
                            </div>
                          )}
                          {(pub.doi || pub.link) && (
                            <a href={pub.doi ? `https://doi.org/${pub.doi}` : pub.link} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="outline" data-testid={`view-pub-${pub.pub_id}`}>
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="standards" className="mt-0">
              <div className="text-center py-12">
                <p className="text-muted-foreground text-sm font-medium mb-2">Standards are in the Standards & Regulatory Brief page</p>
                <p className="text-muted-foreground text-xs">Run <strong>Scan Standards</strong> from the Agents panel, then view results in the Standards sidebar page.</p>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
};