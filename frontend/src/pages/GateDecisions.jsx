// import { useState, useEffect } from 'react';
// import { useParams } from 'react-router-dom';
// import { CheckCircle2, XCircle, AlertCircle, Loader2 } from 'lucide-react';
// import apiService from '@/services/api';
// import { Button } from '@/components/ui/button';
// import { toast } from 'sonner';
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
// import { Label } from '@/components/ui/label';
// import { Input } from '@/components/ui/input';
// import { Textarea } from '@/components/ui/textarea';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// const getDecisionIcon = (decision) => {
//   if (decision === 'approved') return <CheckCircle2 className="w-5 h-5 text-success" />;
//   if (decision === 'rejected') return <XCircle className="w-5 h-5 text-danger" />;
//   return <AlertCircle className="w-5 h-5 text-warning" />;
// };

// const getDecisionColor = (decision) => {
//   if (decision === 'approved') return 'bg-success-bg text-success';
//   if (decision === 'rejected') return 'bg-danger-bg text-danger';
//   return 'bg-warning-bg text-warning';
// };

// // Record Decision Dialog
// const RecordDecisionDialog = ({ trigger }) => {
//   const [open, setOpen] = useState(false);
//   const [formData, setFormData] = useState({
//     gate: '',
//     decision: '',
//     rationale: '',
//     approvers: ''
//   });

//   const handleCreate = () => {
//     if (!formData.gate || !formData.decision) {
//       toast.error('Please fill in required fields');
//       return;
//     }
//     toast.success('Decision recorded!', { description: `${formData.gate} has been marked as ${formData.decision}` });
//     setOpen(false);
//     setFormData({ gate: '', decision: '', rationale: '', approvers: '' });
//   };

//   return (
//     <Dialog open={open} onOpenChange={setOpen}>
//       <DialogTrigger asChild>{trigger}</DialogTrigger>
//       <DialogContent className="sm:max-w-[500px]">
//         <DialogHeader>
//           <DialogTitle>Record Gate Decision</DialogTitle>
//         </DialogHeader>
//         <div className="space-y-4 py-4">
//           <div className="space-y-2">
//             <Label>Gate *</Label>
//             <Select value={formData.gate} onValueChange={(val) => setFormData({ ...formData, gate: val })}>
//               <SelectTrigger>
//                 <SelectValue placeholder="Select gate" />
//               </SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="LandscapeComplete">Landscape Complete</SelectItem>
//                 <SelectItem value="NoveltyReview">Novelty Review</SelectItem>
//                 <SelectItem value="FTOClearance">FTO Clearance</SelectItem>
//                 <SelectItem value="FilingDecision">Filing Decision</SelectItem>
//                 <SelectItem value="FinalApproval">Final Approval</SelectItem>
//               </SelectContent>
//             </Select>
//           </div>
//           <div className="space-y-2">
//             <Label>Decision *</Label>
//             <Select value={formData.decision} onValueChange={(val) => setFormData({ ...formData, decision: val })}>
//               <SelectTrigger>
//                 <SelectValue placeholder="Select decision" />
//               </SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="approved">Approved</SelectItem>
//                 <SelectItem value="approved_with_conditions">Approved with Conditions</SelectItem>
//                 <SelectItem value="rejected">Rejected</SelectItem>
//               </SelectContent>
//             </Select>
//           </div>
//           <div className="space-y-2">
//             <Label>Rationale</Label>
//             <Textarea
//               placeholder="Enter decision rationale..."
//               value={formData.rationale}
//               onChange={(e) => setFormData({ ...formData, rationale: e.target.value })}
//             />
//           </div>
//           <div className="space-y-2">
//             <Label>Approvers</Label>
//             <Input
//               placeholder="e.g., Sarah Chen, VP R&D"
//               value={formData.approvers}
//               onChange={(e) => setFormData({ ...formData, approvers: e.target.value })}
//             />
//           </div>
//         </div>
//         <DialogFooter>
//           <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
//           <Button onClick={handleCreate} className="bg-primary text-white">Record Decision</Button>
//         </DialogFooter>
//       </DialogContent>
//     </Dialog>
//   );
// };

// export const GateDecisions = () => {
//   const { projectId } = useParams();
//   const [project, setProject] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [decisions, setDecisions] = useState([]);

//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         const [projectData, decisionsData] = await Promise.all([
//           apiService.getProject(projectId),
//           apiService.getGateDecisions(projectId)
//         ]);
//         setProject(projectData);
//         setDecisions(decisionsData);
//       } catch (err) {
//         console.error('Failed to fetch gate decisions:', err);
//       } finally {
//         setLoading(false);
//       }
//     };
//     fetchData();
//   }, [projectId]);

//   if (loading) return (
//     <div className="p-8 flex items-center justify-center h-64">
//       <Loader2 className="w-8 h-8 animate-spin text-primary" />
//       <span className="ml-3 text-muted-foreground">Loading...</span>
//     </div>
//   );
//   if (!project) return null;

//   return (
//     <div className="p-8 space-y-6">
//       {/* Header */}
//       <div className="flex items-center justify-between">
//         <div>
//           <h1 className="text-2xl font-semibold text-foreground">Gate Decisions & Approvals</h1>
//           <p className="text-sm text-muted-foreground mt-1">Track project milestones and approval gates</p>
//         </div>
//         <RecordDecisionDialog
//           trigger={
//             <Button data-testid="create-decision-btn" className="bg-primary text-white hover:bg-primary-hover">
//               Record Decision
//             </Button>
//           }
//         />
//       </div>

//       {/* Decision Stats */}
//       <div className="grid grid-cols-4 gap-6">
//         <div className="bg-white border border-border rounded-lg shadow-card p-6">
//           <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Total Gates</div>
//           <div className="text-3xl font-bold text-foreground">{decisions.length}</div>
//         </div>
//         <div className="bg-white border border-border rounded-lg shadow-card p-6">
//           <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Approved</div>
//           <div className="text-3xl font-bold text-foreground">{decisions.filter(d => d.decision === 'approved').length}</div>
//         </div>
//         <div className="bg-white border border-border rounded-lg shadow-card p-6">
//           <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">With Conditions</div>
//           <div className="text-3xl font-bold text-foreground">{decisions.filter(d => d.decision === 'approved_with_conditions').length}</div>
//         </div>
//         <div className="bg-white border border-border rounded-lg shadow-card p-6">
//           <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Pending</div>
//           <div className="text-3xl font-bold text-foreground">0</div>
//         </div>
//       </div>

//       {/* Decision Timeline */}
//       <div className="bg-white border border-border rounded-lg shadow-card p-6">
//         <h2 className="text-xl font-semibold text-foreground mb-6">Decision Timeline</h2>
//         <div className="relative">
//           {/* Timeline Line */}
//           <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />

//           <div className="space-y-8">
//             {decisions.map((decision) => (
//               <div key={decision.decision_id} className="relative pl-16" data-testid={`decision-${decision.decision_id}`}>
//                 {/* Timeline Marker */}
//                 <div className="absolute left-3 top-1 w-6 h-6 rounded-full bg-white border-2 border-border flex items-center justify-center">
//                   <div className={`w-3 h-3 rounded-full ${decision.decision === 'approved' ? 'bg-success' :
//                     decision.decision === 'rejected' ? 'bg-danger' :
//                       'bg-warning'
//                     }`} />
//                 </div>

//                 <div className="border border-border rounded-lg p-6">
//                   <div className="flex items-start justify-between mb-4">
//                     <div>
//                       <div className="flex items-center gap-3 mb-2">
//                         {getDecisionIcon(decision.decision)}
//                         <h3 className="text-lg font-semibold text-foreground">{decision.gate.replace(/([A-Z])/g, ' $1').trim()}</h3>
//                         <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ${getDecisionColor(decision.decision)}`}>
//                           {decision.decision.replace('_', ' ')}
//                         </span>
//                       </div>
//                       <div className="text-sm text-muted-foreground">
//                         {new Date(decision.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
//                       </div>
//                     </div>
//                   </div>

//                   <div className="mb-4">
//                     <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Rationale</div>
//                     <p className="text-sm text-foreground">{decision.rationale}</p>
//                   </div>

//                   <div>
//                     <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Approvers</div>
//                     <div className="flex flex-wrap gap-2">
//                       {decision.approvers.map((approver, idx) => (
//                         <span key={idx} className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-primary-light text-primary">
//                           {approver}
//                         </span>
//                       ))}
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, AlertCircle, Loader2, Trash2 } from 'lucide-react';
import apiService from '@/services/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const getDecisionIcon = (decision) => {
  if (decision === 'approved') return <CheckCircle2 className="w-5 h-5 text-success" />;
  if (decision === 'rejected') return <XCircle className="w-5 h-5 text-danger" />;
  return <AlertCircle className="w-5 h-5 text-warning" />;
};

const getDecisionColor = (decision) => {
  if (decision === 'approved') return 'bg-success-bg text-success';
  if (decision === 'rejected') return 'bg-danger-bg text-danger';
  return 'bg-warning-bg text-warning';
};

const RecordDecisionDialog = ({ trigger, projectId, onCreated }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    gate: '', decision: '', rationale: '', approvers: ''
  });

  const handleCreate = async () => {
    if (!formData.gate || !formData.decision) {
      toast.error('Gate and Decision are required');
      return;
    }
    try {
      setLoading(true);
      await apiService.createGateDecision({
        project_id: projectId,
        gate: formData.gate,
        decision: formData.decision,
        rationale: formData.rationale,
        approvers: formData.approvers
          ? formData.approvers.split(',').map(a => a.trim()).filter(Boolean)
          : [],
        conditions: [],
      });
      toast.success('Decision recorded!', {
        description: `${formData.gate} marked as ${formData.decision.replace('_', ' ')}`
      });
      setOpen(false);
      setFormData({ gate: '', decision: '', rationale: '', approvers: '' });
      onCreated?.();
    } catch {
      toast.error('Failed to record decision');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader><DialogTitle>Record Gate Decision</DialogTitle></DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Gate *</Label>
            <Select value={formData.gate} onValueChange={(val) => setFormData({ ...formData, gate: val })}>
              <SelectTrigger><SelectValue placeholder="Select gate" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="LandscapeComplete">Landscape Complete</SelectItem>
                <SelectItem value="NoveltyReview">Novelty Review</SelectItem>
                <SelectItem value="FTOClearance">FTO Clearance</SelectItem>
                <SelectItem value="FilingDecision">Filing Decision</SelectItem>
                <SelectItem value="FinalApproval">Final Approval</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Decision *</Label>
            <Select value={formData.decision} onValueChange={(val) => setFormData({ ...formData, decision: val })}>
              <SelectTrigger><SelectValue placeholder="Select decision" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="approved_with_conditions">Approved with Conditions</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Rationale</Label>
            <Textarea
              placeholder="Enter decision rationale..."
              value={formData.rationale}
              onChange={(e) => setFormData({ ...formData, rationale: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Approvers <span className="text-muted-foreground text-xs">(comma separated)</span></Label>
            <Input
              placeholder="e.g., Sarah Chen, VP R&D"
              value={formData.approvers}
              onChange={(e) => setFormData({ ...formData, approvers: e.target.value })}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate} className="bg-primary text-white" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Record Decision
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const GateDecisions = () => {
  const { projectId } = useParams();
  const [loading, setLoading] = useState(true);
  const [decisions, setDecisions] = useState([]);

  const fetchDecisions = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiService.getGateDecisions(projectId);
      setDecisions(data);
    } catch (err) {
      console.error('Failed to fetch gate decisions:', err);
      toast.error('Failed to load decisions');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchDecisions();
  }, [fetchDecisions]);

  const handleDelete = async (decisionId) => {
    try {
      await apiService.deleteGateDecision(decisionId);
      setDecisions(prev => prev.filter(d => d.decision_id !== decisionId));
      toast.success('Decision deleted');
    } catch {
      toast.error('Failed to delete decision');
    }
  };

  if (loading) return (
    <div className="p-8 flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <span className="ml-3 text-muted-foreground">Loading...</span>
    </div>
  );

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Gate Decisions & Approvals</h1>
          <p className="text-sm text-muted-foreground mt-1">Track project milestones and approval gates</p>
        </div>
        <RecordDecisionDialog
          projectId={projectId}
          onCreated={fetchDecisions}
          trigger={
            <Button className="bg-primary text-white hover:bg-primary-hover">
              Record Decision
            </Button>
          }
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-6">
        {[
          { label: 'Total Gates', value: decisions.length },
          { label: 'Approved', value: decisions.filter(d => d.decision === 'approved').length },
          { label: 'With Conditions', value: decisions.filter(d => d.decision === 'approved_with_conditions').length },
          { label: 'Rejected', value: decisions.filter(d => d.decision === 'rejected').length },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white border border-border rounded-lg shadow-card p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">{label}</div>
            <div className="text-3xl font-bold text-foreground">{value}</div>
          </div>
        ))}
      </div>

      {/* Timeline */}
      <div className="bg-white border border-border rounded-lg shadow-card p-6">
        <h2 className="text-xl font-semibold text-foreground mb-6">Decision Timeline</h2>

        {decisions.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">
            No gate decisions yet. Record the first decision to get started.
          </p>
        ) : (
          <div className="relative">
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />
            <div className="space-y-8">
              {decisions.map((decision) => (
                <div key={decision.decision_id} className="relative pl-16">
                  <div className="absolute left-3 top-1 w-6 h-6 rounded-full bg-white border-2 border-border flex items-center justify-center">
                    <div className={`w-3 h-3 rounded-full ${
                      decision.decision === 'approved' ? 'bg-success' :
                      decision.decision === 'rejected' ? 'bg-danger' : 'bg-warning'
                    }`} />
                  </div>

                  <div className="border border-border rounded-lg p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          {getDecisionIcon(decision.decision)}
                          <h3 className="text-lg font-semibold text-foreground">
                            {decision.gate.replace(/([A-Z])/g, ' $1').trim()}
                          </h3>
                          <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ${getDecisionColor(decision.decision)}`}>
                            {decision.decision.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(decision.date).toLocaleDateString('en-US', {
                            year: 'numeric', month: 'long', day: 'numeric'
                          })}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(decision.decision_id)}
                        className="text-danger hover:bg-danger-bg"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>

                    {decision.rationale && (
                      <div className="mb-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Rationale</div>
                        <p className="text-sm text-foreground">{decision.rationale}</p>
                      </div>
                    )}

                    {decision.conditions?.length > 0 && (
                      <div className="mb-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Conditions</div>
                        <ul className="space-y-1">
                          {decision.conditions.map((c, i) => (
                            <li key={i} className="text-sm text-foreground flex gap-2">
                              <span className="text-warning">•</span>{c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {decision.approvers?.length > 0 && (
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Approvers</div>
                        <div className="flex flex-wrap gap-2">
                          {decision.approvers.map((approver, idx) => (
                            <span key={idx} className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-primary-light text-primary">
                              {approver}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};