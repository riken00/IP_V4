import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { BookOpen, ExternalLink, Loader2 } from 'lucide-react';
import apiService from '@/services/api';
import { Button } from '@/components/ui/button';

export const StandardsBrief = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [standards, setStandards] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projectData, standardsData] = await Promise.all([
          apiService.getProject(projectId),
          apiService.getStandards(projectId)
        ]);
        setProject(projectData);
        setStandards(standardsData);
      } catch (err) {
        console.error('Failed to fetch standards:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [projectId]);

  if (loading) return (
    <div className="p-8 flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <span className="ml-3 text-muted-foreground">Loading...</span>
    </div>
  );
  if (!project) return null;

  const avgRelevance = standards.length > 0
    ? (standards.reduce((sum, s) => sum + (s.relevance_score || 0), 0) / standards.length * 100).toFixed(0)
    : 0;
  const uniqueBodies = new Set(standards.map(s => s.body)).size;

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Standards & Regulatory Brief</h1>
          <p className="text-sm text-muted-foreground mt-1">Track relevant technical standards and regulatory frameworks</p>
        </div>
        <Button data-testid="export-standards-brief-btn" className="bg-primary text-white hover:bg-primary-hover">
          Export Brief
        </Button>
      </div>

      {/* Standards Overview */}
      <div className="grid grid-cols-3 gap-6">
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Total Standards</div>
          <div className="text-3xl font-bold text-foreground">{standards.length}</div>
        </div>
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Standards Bodies</div>
          <div className="text-3xl font-bold text-foreground">{uniqueBodies}</div>
        </div>
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Avg Relevance</div>
          <div className="text-3xl font-bold text-foreground">{avgRelevance}%</div>
        </div>
      </div>

      {/* Standards List */}
      <div className="bg-white border border-border rounded-lg shadow-card p-6">
        <h2 className="text-xl font-semibold text-foreground mb-6">Relevant Standards</h2>

        {standards.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="font-medium mb-1">No standards data yet</p>
            <p className="text-sm">Run the <strong>Standards Scan</strong> agent from the Agents panel to automatically identify relevant standards for this project.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {standards.map((std) => (
              <div key={std.std_id} className="border border-border rounded-lg p-6" data-testid={`standard-${std.std_id}`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="inline-flex items-center rounded px-3 py-1 text-xs font-semibold bg-primary-light text-primary">
                        {std.body}
                      </span>
                      <h3 className="text-lg font-semibold text-foreground">{std.title}</h3>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                      <span className="font-medium">{std.std_id}</span>
                      {std.version && <span>Version {std.version}</span>}
                      {std.date && <span>Published: {std.date}</span>}
                    </div>
                    <p className="text-sm text-foreground mb-4">{std.scope}</p>

                    {/* Relevance & Confidence */}
                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">Relevance:</span>
                        <div className="w-32 bg-gray-200 rounded-full h-1.5">
                          <div className="bg-primary h-1.5 rounded-full" style={{ width: `${(std.relevance_score || 0) * 100}%` }} />
                        </div>
                        <span className="text-xs font-semibold text-foreground">{((std.relevance_score || 0) * 100).toFixed(0)}%</span>
                      </div>
                      {std.confidence && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Confidence:</span>
                          <span className="text-xs font-semibold text-foreground">{((std.confidence || 0) * 100).toFixed(0)}%</span>
                        </div>
                      )}
                    </div>
                  </div>
                  {std.link && (
                    <a href={std.link} target="_blank" rel="noopener noreferrer">
                      <Button size="sm" variant="outline" data-testid={`view-standard-${std.std_id}`}>
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};