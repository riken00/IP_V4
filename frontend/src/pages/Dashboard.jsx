import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, TrendingUp, AlertCircle, Clock, CheckCircle2, Loader2 } from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { Button } from '@/components/ui/button';
import { CreateTaskDialog } from '@/components/ActionDialogs';
import apiService from '@/services/api';

export const Dashboard = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [signals, setSignals] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [projectsData, signalsData] = await Promise.all([
          apiService.getProjects(),
          apiService.getSignals(4),
        ]);
        setProjects(projectsData);
        setSignals(signalsData);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Activity trend chart
  const activityOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      axisLine: { lineStyle: { color: '#DFE1E6' } },
      axisLabel: { color: '#5E6C84' }
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#DFE1E6' } },
      axisLabel: { color: '#5E6C84' },
      splitLine: { lineStyle: { color: '#F4F5F7' } }
    },
    series: [
      {
        name: 'Agent Runs',
        type: 'bar',
        data: [12, 18, 15, 22, 19, 8, 5],
        itemStyle: { color: '#0052CC' }
      }
    ]
  };

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground">IP Intelligence Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Welcome back, Sarah. Here's your IP research overview.</p>
        </div>
        <Link to="/ip/projects/new">
          <Button data-testid="create-project-btn" className="bg-primary text-white hover:bg-primary-hover">
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        </Link>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-4 gap-6">
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <span className="text-xs font-semibold text-success">+12%</span>
          </div>
          <h3 className="text-2xl font-bold text-foreground">{projects.filter(p => p.status !== 'archived').length}</h3>
          <p className="text-xs text-muted-foreground mt-1">Active Projects</p>
        </div>

        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-full bg-warning-bg flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-warning" />
            </div>
            <span className="text-xs font-semibold text-warning">3 High</span>
          </div>
          <h3 className="text-2xl font-bold text-foreground">5</h3>
          <p className="text-xs text-muted-foreground mt-1">FTO Issues</p>
        </div>

        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-full bg-success-bg flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-success" />
            </div>
            <span className="text-xs font-semibold text-success">87% done</span>
          </div>
          <h3 className="text-2xl font-bold text-foreground">13</h3>
          <p className="text-xs text-muted-foreground mt-1">Tasks This Week</p>
        </div>

        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-full bg-danger-bg flex items-center justify-center">
              <Clock className="w-5 h-5 text-danger" />
            </div>
            <span className="text-xs font-semibold text-danger">2 new</span>
          </div>
          <h3 className="text-2xl font-bold text-foreground">8</h3>
          <p className="text-xs text-muted-foreground mt-1">New Signals</p>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Projects Overview */}
        <div className="col-span-8 bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-foreground">Recent Projects</h2>
            <Link to="/ip/projects" className="text-sm text-primary hover:text-primary-hover font-medium">
              View All →
            </Link>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span className="ml-2 text-muted-foreground">Loading projects...</span>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-sm text-danger">{error}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {projects.map((project) => (
                <Link
                  key={project.project_id}
                  to={`/ip/projects/${project.project_id}`}
                  data-testid={`project-card-${project.project_id}`}
                  className="block border border-border rounded-lg p-4 hover:shadow-dropdown transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-base font-semibold text-foreground">{project.name}</h3>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${project.priority === 'critical' ? 'bg-danger-bg text-danger' :
                            project.priority === 'high' ? 'bg-warning-bg text-warning' :
                              'bg-success-bg text-success'
                          }`}>
                          {project.priority}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{project.domain}</p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>Coverage: {project.coverage || 0}%</span>
                        <span>Risk: {project.risk_level || 0}/5</span>
                        <span>Actions: {project.open_actions || 0}</span>
                        <span>Updated: {project.last_agent_update ? new Date(project.last_agent_update).toLocaleDateString() : 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Activity Chart */}
        <div className="col-span-4 bg-white border border-border rounded-lg shadow-card p-6">
          <h2 className="text-xl font-semibold text-foreground mb-6">Agent Activity</h2>
          <ReactECharts option={activityOption} style={{ height: '200px' }} />
        </div>
      </div>

      {/* Recent Signals */}
      <div className="bg-white border border-border rounded-lg shadow-card p-6">
        <h2 className="text-xl font-semibold text-foreground mb-6">Recent Signals</h2>
        {signals.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No signals yet. They will appear here when available.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {signals.slice(0, 4).map((signal) => (
              <div key={signal.signal_id} className="border border-border rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="text-sm font-semibold text-foreground flex-1">{signal.title}</h4>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${signal.impact === 'high' ? 'bg-danger-bg text-danger' :
                      signal.impact === 'medium' ? 'bg-warning-bg text-warning' :
                        'bg-muted text-muted-foreground'
                    }`}>
                    {signal.impact}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mb-2">{signal.entity} • {signal.date}</p>
                <p className="text-xs text-foreground">{signal.summary}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};