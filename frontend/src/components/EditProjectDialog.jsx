import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import apiService from '@/services/api';

export const EditProjectDialog = ({ project, isOpen, onOpenChange, onUpdate }) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        domain: '',
        objectives: '',
        priority: '',
    });

    useEffect(() => {
        if (project && isOpen) {
            setFormData({
                name: project.name || '',
                domain: project.domain || '',
                objectives: project.objectives || '',
                priority: project.priority || 'medium',
            });
        }
    }, [project, isOpen]);

    const handleUpdate = async () => {
        if (!formData.name || !formData.domain || !formData.objectives) {
            toast.error('Please fill in required fields');
            return;
        }

        try {
            setLoading(true);
            const updated = await apiService.updateProject(project.project_id, formData);
            toast.success('Project updated successfully');
            if (onUpdate) onUpdate(updated);
            onOpenChange(false);
        } catch (err) {
            console.error('Failed to update project:', err);
            toast.error('Failed to update project');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Edit Project Details</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="edit-name">Project Name *</Label>
                        <Input
                            id="edit-name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="Project Name"
                            data-testid="edit-project-name-input"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="edit-domain">Technology Domain *</Label>
                        <Input
                            id="edit-domain"
                            value={formData.domain}
                            onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                            placeholder="Technology Domain"
                            data-testid="edit-project-domain-input"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="edit-objectives">Research Objectives *</Label>
                        <Textarea
                            id="edit-objectives"
                            value={formData.objectives}
                            onChange={(e) => setFormData({ ...formData, objectives: e.target.value })}
                            placeholder="Objectives"
                            rows={4}
                            data-testid="edit-project-objectives-input"
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleUpdate} disabled={loading} className="bg-primary text-white">
                        {loading ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                            <Save className="w-4 h-4 mr-2" />
                        )}
                        Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
