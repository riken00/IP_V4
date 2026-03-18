import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import apiService from '@/services/api';

export const ProjectsList = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const data = await apiService.getProjects();
        setProjects(data);
      } catch (error) {
        console.error('Failed to fetch projects:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);
  
  const filteredProjects = projects.filter(p => 
    searchQuery === '' || 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.domain.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground">Projects</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your IP research projects</p>
        </div>
        <Link to="/ip/projects/new">
          <Button data-testid="create-new-project-btn" className="bg-primary text-white hover:bg-primary-hover">
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search projects..." 
            className="pl-10"
            data-testid="search-projects-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button variant="outline" data-testid="filter-projects-btn">
          <Filter className="w-4 h-4 mr-2" />
          Filter
        </Button>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Loading projects...</span>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">{searchQuery ? 'No projects match your search' : 'No projects yet'}</p>
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-4">
        {filteredProjects.map((project) => (
          <Link
            key={project.project_id}
            to={`/ip/projects/${project.project_id}`}
            data-testid={`project-item-${project.project_id}`}
            className="bg-white border border-border rounded-lg shadow-card p-6 hover:shadow-dropdown transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-2xl font-semibold text-foreground">{project.name}</h2>
                  <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    project.status === 'active' ? 'bg-success-bg text-success' : 'bg-muted text-muted-foreground'
                  }`}>
                    {project.status}
                  </span>
                  <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    project.priority === 'critical' ? 'bg-danger-bg text-danger' :
                    project.priority === 'high' ? 'bg-warning-bg text-warning' :
                    'bg-primary-light text-primary'
                  }`}>
                    {project.priority}
                  </span>
                </div>
                
                <p className="text-base text-muted-foreground mb-4">{project.domain}</p>
                
                <p className="text-sm text-foreground mb-4">{project.objectives}</p>

                <div className="flex items-center gap-6">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Coverage</div>
                    <div className="text-lg font-semibold text-foreground">{project.coverage}%</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Risk Level</div>
                    <div className="text-lg font-semibold text-foreground">{project.risk_level}/5</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Open Actions</div>
                    <div className="text-lg font-semibold text-foreground">{project.open_actions}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Lead</div>
                    <div className="text-sm font-medium text-foreground">{project.owners?.lead || 'Unassigned'}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Last Updated</div>
                    <div className="text-sm font-medium text-foreground">
                      {project.last_agent_update ? new Date(project.last_agent_update).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
      )}
    </div>
  );
};