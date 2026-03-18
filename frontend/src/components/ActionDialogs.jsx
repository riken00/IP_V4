import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, CheckCircle2 } from 'lucide-react';
import apiService from '@/services/api';

export const CreateTaskDialog = ({ trigger, projectId, onTaskCreated }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assignee: '',
    priority: 'medium',
    dueDate: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast.error('Please enter a task title');
      return;
    }
    
    if (!formData.assignee) {
      toast.error('Please select an assignee');
      return;
    }
    
    setLoading(true);
    
    try {
      // Call the backend API to create the task
      const taskPayload = {
        project_id: projectId,
        title: formData.title,
        assignee: formData.assignee,
        due_date: formData.dueDate || new Date().toISOString().split('T')[0],
        status: 'pending'
      };
      
      const newTask = await apiService.createTask(taskPayload);
      
      toast.success('Task created successfully!', {
        description: `"${formData.title}" has been added to the project`
      });
      
      if (onTaskCreated) {
        onTaskCreated(newTask);
      }
      
      setFormData({
        title: '',
        description: '',
        assignee: '',
        priority: 'medium',
        dueDate: '',
      });
      setOpen(false);
    } catch (error) {
      console.error('Failed to create task:', error);
      toast.error('Failed to create task', {
        description: 'Please try again later'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button data-testid="create-task-trigger" className="bg-primary text-white hover:bg-primary-hover">
            <Plus className="w-4 h-4 mr-2" />
            Add Task
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create New Task</DialogTitle>
          <DialogDescription>Add a new task to the project workflow</DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Task Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Enter task title..."
              data-testid="task-title-input"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe the task..."
              data-testid="task-description-input"
              rows={3}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="assignee">Assignee</Label>
              <Select value={formData.assignee} onValueChange={(val) => setFormData({ ...formData, assignee: val })}>
                <SelectTrigger data-testid="task-assignee-select">
                  <SelectValue placeholder="Select assignee" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sarah_chen">Sarah Chen</SelectItem>
                  <SelectItem value="mark_rodriguez">Mark Rodriguez</SelectItem>
                  <SelectItem value="anna_kim">Anna Kim</SelectItem>
                  <SelectItem value="james_wilson">James Wilson</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select value={formData.priority} onValueChange={(val) => setFormData({ ...formData, priority: val })}>
                <SelectTrigger data-testid="task-priority-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="dueDate">Due Date</Label>
            <Input
              id="dueDate"
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              data-testid="task-due-date-input"
            />
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} data-testid="cancel-task-btn">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} data-testid="submit-task-btn" className="bg-primary text-white hover:bg-primary-hover">
              {loading ? 'Creating...' : 'Create Task'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// Generic Action Button with toast feedback
export const ActionButton = ({ 
  children, 
  onClick, 
  actionName = 'Action',
  successMessage,
  variant = 'default',
  className = '',
  testId,
  ...props 
}) => {
  const [loading, setLoading] = useState(false);
  
  const handleClick = async () => {
    setLoading(true);
    toast.loading(`${actionName} in progress...`, { id: actionName });
    
    // Simulate action
    setTimeout(() => {
      if (onClick) onClick();
      toast.success(successMessage || `${actionName} completed!`, { id: actionName });
      setLoading(false);
    }, 1500);
  };
  
  return (
    <Button
      onClick={handleClick}
      disabled={loading}
      variant={variant}
      className={className}
      data-testid={testId}
      {...props}
    >
      {loading ? 'Processing...' : children}
    </Button>
  );
};

// Confirmation Dialog for important actions
export const ConfirmActionDialog = ({ 
  trigger, 
  title, 
  description, 
  actionLabel = 'Confirm',
  onConfirm,
  variant = 'default' 
}) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleConfirm = () => {
    setLoading(true);
    setTimeout(() => {
      if (onConfirm) onConfirm();
      setLoading(false);
      setOpen(false);
      toast.success(`${title} completed successfully!`);
    }, 1000);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleConfirm} 
            disabled={loading}
            className={variant === 'destructive' ? 'bg-danger text-white hover:bg-danger/90' : 'bg-primary text-white hover:bg-primary-hover'}
          >
            {loading ? 'Processing...' : actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
