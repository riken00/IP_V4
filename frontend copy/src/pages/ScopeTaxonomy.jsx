import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Target, Plus, Loader2 } from 'lucide-react';
import apiService from '@/services/api';
import { Button } from '@/components/ui/button';
import ReactECharts from 'echarts-for-react';

export const ScopeTaxonomy = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const data = await apiService.getProject(projectId);
        setProject(data);
      } catch (err) {
        console.error('Failed to fetch project:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProject();
  }, [projectId]);

  if (loading) return (
    <div className="p-8 flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <span className="ml-3 text-muted-foreground">Loading...</span>
    </div>
  );
  if (!project) return null;

  // Taxonomy tree visualization
  const taxonomyOption = {
    tooltip: { trigger: 'item', triggerOn: 'mousemove' },
    series: [
      {
        type: 'tree',
        data: [
          {
            name: project.domain,
            children: [
              {
                name: 'Safety Mechanisms',
                children: [
                  { name: 'Real-time Monitoring' },
                  { name: 'Rule-based Filters' },
                  { name: 'ML-based Detection' }
                ]
              },
              {
                name: 'Compliance Frameworks',
                children: [
                  { name: 'Regulatory Standards' },
                  { name: 'Industry Guidelines' }
                ]
              },
              {
                name: 'Implementation',
                children: [
                  { name: 'API Integration' },
                  { name: 'Edge Deployment' },
                  { name: 'Cloud Services' }
                ]
              }
            ]
          }
        ],
        top: '5%',
        left: '10%',
        bottom: '5%',
        right: '20%',
        symbolSize: 10,
        label: {
          position: 'left',
          verticalAlign: 'middle',
          align: 'right',
          fontSize: 12,
          color: '#172B4D'
        },
        leaves: {
          label: {
            position: 'right',
            verticalAlign: 'middle',
            align: 'left'
          }
        },
        expandAndCollapse: true,
        animationDuration: 550,
        animationDurationUpdate: 750,
        itemStyle: { color: '#0052CC' },
        lineStyle: { color: '#DFE1E6' }
      }
    ]
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Scope & Taxonomy</h1>
          <p className="text-sm text-muted-foreground mt-1">Define and refine the technology classification</p>
        </div>
        <Button data-testid="regenerate-taxonomy-btn" className="bg-primary text-white hover:bg-primary-hover">
          Regenerate Taxonomy
        </Button>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Scope Definition */}
        <div className="col-span-4 space-y-6">
          <div className="bg-white border border-border rounded-lg shadow-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Scope Definition</h2>

            <div className="space-y-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Keywords (Included)</div>
                <div className="flex flex-wrap gap-2">
                  {project.scope_keywords.map((keyword, idx) => (
                    <span key={idx} className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-success-bg text-success">
                      {keyword}
                    </span>
                  ))}
                </div>
                <Button size="sm" variant="outline" className="mt-2" data-testid="add-keyword-btn">
                  <Plus className="w-3 h-3 mr-1" />
                  Add Keyword
                </Button>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Exclusions</div>
                <div className="flex flex-wrap gap-2">
                  {project.exclusions.map((exclusion, idx) => (
                    <span key={idx} className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-danger-bg text-danger">
                      {exclusion}
                    </span>
                  ))}
                </div>
                <Button size="sm" variant="outline" className="mt-2" data-testid="add-exclusion-btn">
                  <Plus className="w-3 h-3 mr-1" />
                  Add Exclusion
                </Button>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Geographies</div>
                <div className="flex flex-wrap gap-2">
                  {project.geographies.map((geo, idx) => (
                    <span key={idx} className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-primary-light text-primary">
                      {geo}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Time Range</div>
                <div className="text-sm text-foreground">{project.time_range}</div>
              </div>
            </div>
          </div>

          {/* Coverage Stats */}
          <div className="bg-white border border-border rounded-lg shadow-card p-6">
            <h3 className="text-base font-semibold text-foreground mb-4">Coverage Analysis</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Patents Covered</span>
                <span className="text-sm font-semibold text-foreground">1,247</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Publications Covered</span>
                <span className="text-sm font-semibold text-foreground">856</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Standards Covered</span>
                <span className="text-sm font-semibold text-foreground">12</span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-border">
                <span className="text-sm font-semibold text-foreground">Overall Coverage</span>
                <span className="text-lg font-bold text-primary">{project.coverage}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Taxonomy Tree */}
        <div className="col-span-8">
          <div className="bg-white border border-border rounded-lg shadow-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Technology Taxonomy Tree</h2>
              <Button size="sm" variant="outline" data-testid="edit-taxonomy-btn">
                Edit Structure
              </Button>
            </div>
            <div className="border border-border rounded-lg p-4">
              <ReactECharts option={taxonomyOption} style={{ height: '500px' }} />
            </div>
            <div className="mt-4 text-xs text-muted-foreground">
              <strong>Note:</strong> AI-generated taxonomy based on project keywords and domain analysis. Click nodes to expand/collapse branches.
            </div>
          </div>

          {/* Key Classification Codes */}
          <div className="bg-white border border-border rounded-lg shadow-card p-6 mt-6">
            <h3 className="text-base font-semibold text-foreground mb-4">Key Classification Codes</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">IPC/CPC Classes</div>
                <div className="space-y-2">
                  {['G06N 3/08 - Neural networks', 'G06N 20/00 - Machine learning', 'G06F 21/62 - Data security'].map((code, idx) => (
                    <div key={idx} className="text-sm text-foreground border-l-2 border-primary pl-3">
                      {code}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Technical Keywords</div>
                <div className="flex flex-wrap gap-2">
                  {['AI Safety', 'Guardrails', 'Content Moderation', 'NLP', 'Ethics', 'Compliance'].map((kw, idx) => (
                    <span key={idx} className="inline-flex items-center rounded px-2 py-1 text-xs font-medium bg-muted text-foreground">
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};