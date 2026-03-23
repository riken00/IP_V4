import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getEvidencePacksByProject } from '@/lib/mockData';
import { FileText, Calendar, Users, Target, ExternalLink, Plus, Loader2, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ReactECharts from 'echarts-for-react';
import { CreateTaskDialog } from '@/components/ActionDialogs';
import { EditProjectDialog } from '@/components/EditProjectDialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import apiService from '@/services/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export const ProjectOverview = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const packs = getEvidencePacksByProject(projectId);

  // State for project fetched from backend
  const [project, setProject] = useState(null);
  const [projectLoading, setProjectLoading] = useState(true);
  const [projectError, setProjectError] = useState(null);

  // State for tasks fetched from backend
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState(null);

  // Edit/Delete state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Fetch project from backend
  useEffect(() => {
    const fetchProject = async () => {
      try {
        setProjectLoading(true);
        const data = await apiService.getProject(projectId);
        setProject(data);
        setProjectError(null);
      } catch (err) {
        console.error('Failed to fetch project:', err);
        setProjectError('Project not found');
      } finally {
        setProjectLoading(false);
      }
    };
    fetchProject();
  }, [projectId]);

  // Fetch tasks from backend
  const fetchTasks = useCallback(async () => {
    try {
      setTasksLoading(true);
      const fetchedTasks = await apiService.getTasks(projectId);
      setTasks(fetchedTasks);
      setTasksError(null);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      setTasksError('Failed to load tasks');
    } finally {
      setTasksLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Handle new task created
  const handleTaskCreated = (newTask) => {
    setTasks(prevTasks => [newTask, ...prevTasks]);
  };

  const handleDeleteProject = async () => {
    try {
      setDeleting(true);
      await apiService.deleteProject(projectId);
      toast.success('Project archived successfully');
      navigate('/ip/projects');
    } catch (err) {
      console.error('Failed to delete project:', err);
      toast.error('Failed to archive project');
    } finally {
      setDeleting(false);
      setIsDeleteOpen(false);
    }
  };

  if (projectLoading) {
    return (
      <div className="p-8 flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading project...</span>
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <div className="p-8">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-foreground">Project not found</h2>
          <Link to="/ip/projects" className="text-primary hover:text-primary-hover mt-4 inline-block">
            Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  // Progress chart
  const progressOption = {
    tooltip: { trigger: 'item' },
    legend: {
      orient: 'vertical',
      left: 'left',
      textStyle: { color: '#5E6C84' }
    },
    series: [
      {
        name: 'Progress',
        type: 'pie',
        radius: '70%',
        data: [
          { value: 85, name: 'Complete', itemStyle: { color: '#00875A' } },
          { value: 15, name: 'Remaining', itemStyle: { color: '#F4F5F7' } },
        ],
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{project.name}</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm text-muted-foreground">{project.domain}</span>
            <span className="text-muted-foreground">·</span>
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${project.status === 'active' ? 'bg-success-bg text-success' : 'bg-muted text-muted-foreground'
              }`}>
              {project.status}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditOpen(true)}
            data-testid="edit-project-btn"
          >
            <Edit2 className="w-4 h-4 mr-2" />
            Edit Project
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-danger hover:bg-danger-bg hover:text-danger border-danger/30"
            onClick={() => setIsDeleteOpen(true)}
            data-testid="delete-project-btn"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Archive
          </Button>
        </div>
      </div>

      <EditProjectDialog
        project={project}
        isOpen={isEditOpen}
        onOpenChange={setIsEditOpen}
        onUpdate={setProject}
      />

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-danger">
              <AlertTriangle className="w-5 h-5" />
              Archive Project?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will mark the project as archived. It will no longer appear in your active projects list, but its data will be preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDeleteProject();
              }}
              className="bg-danger text-white hover:bg-danger/90"
              disabled={deleting}
            >
              {deleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
              Archive Project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Overview Cards */}
      <div className="grid grid-cols-4 gap-6">
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center">
              <Target className="w-5 h-5 text-primary" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Objectives</div>
          </div>
          <p className="text-sm text-foreground">{project.objectives}</p>
        </div>

        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-success-bg flex items-center justify-center">
              <FileText className="w-5 h-5 text-success" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Evidence Packs</div>
          </div>
          <div className="text-3xl font-bold text-foreground">{packs.length}</div>
          <p className="text-xs text-muted-foreground mt-1">{packs.filter(p => p.approvals.length > 0).length} approved</p>
        </div>

        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-warning-bg flex items-center justify-center">
              <Calendar className="w-5 h-5 text-warning" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Active Tasks</div>
          </div>
          <div className="text-3xl font-bold text-foreground">{tasks.filter(t => t.status === 'in_progress').length}</div>
          <p className="text-xs text-muted-foreground mt-1">{tasks.filter(t => t.status === 'pending').length} pending</p>
        </div>

        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Team</div>
          </div>
          <p className="text-sm font-semibold text-foreground">{project.owners.lead}</p>
          <p className="text-xs text-muted-foreground">{project.owners.analyst}</p>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Project Details */}
        <div className="col-span-8 space-y-6">
          {/* Scope */}
          <div className="bg-white border border-border rounded-lg shadow-card p-6">
            <h2 className="text-xl font-semibold text-foreground mb-4">Project Scope</h2>
            <div className="space-y-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Keywords</div>
                <div className="flex flex-wrap gap-2">
                  {project.scope_keywords.map((keyword, idx) => (
                    <span key={idx} className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-primary-light text-primary">
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Exclusions</div>
                <div className="flex flex-wrap gap-2">
                  {project.exclusions.map((exclusion, idx) => (
                    <span key={idx} className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-muted text-muted-foreground">
                      {exclusion}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Geographies</div>
                <div className="flex flex-wrap gap-2">
                  {project.geographies.map((geo, idx) => (
                    <span key={idx} className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-success-bg text-success">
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

          {/* Recent Tasks */}
          <div className="bg-white border border-border rounded-lg shadow-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Recent Tasks</h2>
              <div className="flex items-center gap-2">
                <CreateTaskDialog
                  projectId={projectId}
                  onTaskCreated={handleTaskCreated}
                  trigger={
                    <Button size="sm" data-testid="add-task-btn" className="bg-primary text-white hover:bg-primary-hover">
                      <Plus className="w-4 h-4 mr-1" />
                      Add Task
                    </Button>
                  }
                />
              </div>
            </div>

            {tasksLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="ml-2 text-muted-foreground">Loading tasks...</span>
              </div>
            ) : tasksError ? (
              <div className="text-center py-8">
                <p className="text-sm text-danger">{tasksError}</p>
                <Button variant="outline" size="sm" onClick={fetchTasks} className="mt-2">
                  Retry
                </Button>
              </div>
            ) : tasks.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">No tasks yet. Create one to get started!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map((task) => (
                  <div key={task.task_id} className="border border-border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="text-sm font-semibold text-foreground flex-1">{task.title}</h4>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${task.status === 'in_progress' ? 'bg-warning-bg text-warning' :
                        task.status === 'completed' ? 'bg-success-bg text-success' :
                          'bg-muted text-muted-foreground'
                        }`}>
                        {task.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>Assignee: {task.assignee}</span>
                      <span>Due: {task.due_date}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Evidence Packs */}
          <div className="bg-white border border-border rounded-lg shadow-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Evidence Packs</h2>
              <Link to={`/ip/projects/${projectId}/evidence-pack`} className="text-sm text-primary hover:text-primary-hover font-medium">
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              {packs.map((pack) => (
                <div key={pack.pack_id} className="border border-border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-semibold text-foreground">{pack.type}</h4>
                        <span className="text-xs text-muted-foreground">{pack.version}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {pack.sections.map((section, idx) => (
                          <span key={idx} className="text-xs text-muted-foreground">• {section}</span>
                        ))}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" data-testid={`download-pack-${pack.pack_id}`}>
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>By: {pack.created_by}</span>
                    <span>Updated: {new Date(pack.last_updated).toLocaleDateString()}</span>
                    {pack.approvals.length > 0 && (
                      <span className="text-success">✓ Approved</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="col-span-4 space-y-6">
          {/* Progress */}
          <div className="bg-white border border-border rounded-lg shadow-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Coverage Progress</h3>
            <ReactECharts option={progressOption} style={{ height: '200px' }} />
          </div>

          {/* Quick Actions */}
          <div className="bg-white border border-border rounded-lg shadow-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <Link to={`/ip/projects/${projectId}/landscape`}>
                <Button className="w-full justify-start" variant="outline" data-testid="goto-landscape-btn">
                  View Landscape
                </Button>
              </Link>
              <Link to={`/ip/projects/${projectId}/novelty`}>
                <Button className="w-full justify-start" variant="outline" data-testid="goto-novelty-btn">
                  Run Novelty Check
                </Button>
              </Link>
              <Link to={`/ip/projects/${projectId}/fto`}>
                <Button className="w-full justify-start" variant="outline" data-testid="goto-fto-btn">
                  Review FTO Issues
                </Button>
              </Link>
              <Link to={`/ip/projects/${projectId}/monitoring`}>
                <Button className="w-full justify-start" variant="outline" data-testid="goto-monitoring-btn">
                  Setup Monitoring
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};