import { useParams, Link } from 'react-router-dom';
import { getProjectById } from '@/lib/mockData';
import { AlertCircle, CheckCircle2, Activity, LayoutDashboard } from 'lucide-react';

const getRiskColor = (level) => {
  if (level <= 1) return 'text-success bg-success-bg';
  if (level <= 2) return 'text-warning bg-warning-bg';
  return 'text-danger bg-danger-bg';
};

const getRiskLabel = (level) => {
  if (level <= 1) return 'Low';
  if (level <= 2) return 'Medium';
  return 'High';
};

export const ProjectHealthStrip = () => {
  const { projectId } = useParams();
  const project = getProjectById(projectId);

  if (!project) return null;

  return (
    <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-border" data-testid="project-health-strip">
      <div className="px-6 py-3">
        <div className="flex items-center justify-between">
          {/* Project Info */}
          <div className="flex items-center gap-6">
            <Link
              to={`/ip/projects/${projectId}`}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 transition-colors group"
              title="Return to Project Dashboard"
            >
              <LayoutDashboard className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
              <div className="text-left">
                <h2 className="text-sm font-bold text-foreground leading-tight">{project.name}</h2>
                <p className="text-[10px] text-muted-foreground leading-tight">Project Dashboard</p>
              </div>
            </Link>

            {/* Metrics */}
            <div className="flex items-center gap-4">
              {/* Coverage */}
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Coverage</div>
                  <div className="text-sm font-semibold text-foreground">{project.coverage}%</div>
                </div>
              </div>

              {/* Risk */}
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-warning" />
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Risk</div>
                  <div className="text-sm font-semibold">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${getRiskColor(project.risk_level)}`}>
                      {getRiskLabel(project.risk_level)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Open Actions */}
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Open Actions</div>
                  <div className="text-sm font-semibold text-foreground">{project.open_actions}</div>
                </div>
              </div>

              {/* Last Update */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Last Agent Update</div>
                <div className="text-xs text-foreground">
                  {new Date(project.last_agent_update).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          </div>

          {/* Status Badge */}
          <div>
            <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-success-bg text-success capitalize">
              {project.status}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};