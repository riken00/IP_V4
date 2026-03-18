// import { useState, useEffect } from 'react';
// import { useParams } from 'react-router-dom';
// import { mockWatchRules } from '@/lib/mockData';
// import { Bell, Plus, AlertCircle, History, Loader2 } from 'lucide-react';
// import { Button } from '@/components/ui/button';
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { toast } from 'sonner';
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import apiService from '@/services/api';

// const getImpactColor = (impact) => {
//   if (impact === 'high') return 'bg-danger-bg text-danger';
//   if (impact === 'medium') return 'bg-warning-bg text-warning';
//   return 'bg-muted text-muted-foreground';
// };

// // Watch Rule Creation Dialog
// const CreateWatchRuleDialog = ({ trigger }) => {
//   const [open, setOpen] = useState(false);
//   const [formData, setFormData] = useState({ entities: '', keywords: '', frequency: 'daily' });

//   const handleCreate = () => {
//     toast.success('Watch rule created!', { description: 'You will be notified of matching signals' });
//     setOpen(false);
//     setFormData({ entities: '', keywords: '', frequency: 'daily' });
//   };

//   return (
//     <Dialog open={open} onOpenChange={setOpen}>
//       <DialogTrigger asChild>{trigger}</DialogTrigger>
//       <DialogContent>
//         <DialogHeader>
//           <DialogTitle>Create Watch Rule</DialogTitle>
//         </DialogHeader>
//         <div className="space-y-4 py-4">
//           <div className="space-y-2">
//             <Label>Entities to Monitor</Label>
//             <Input
//               placeholder="e.g., OpenAI, Google, Anthropic"
//               value={formData.entities}
//               onChange={(e) => setFormData({ ...formData, entities: e.target.value })}
//             />
//           </div>
//           <div className="space-y-2">
//             <Label>Keywords</Label>
//             <Input
//               placeholder="e.g., AI safety, guardrails"
//               value={formData.keywords}
//               onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
//             />
//           </div>
//           <div className="space-y-2">
//             <Label>Notification Frequency</Label>
//             <select
//               className="w-full border rounded-md px-3 py-2"
//               value={formData.frequency}
//               onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
//             >
//               <option value="realtime">Real-time</option>
//               <option value="daily">Daily Digest</option>
//               <option value="weekly">Weekly Summary</option>
//             </select>
//           </div>
//         </div>
//         <DialogFooter>
//           <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
//           <Button onClick={handleCreate} className="bg-primary text-white">Create Rule</Button>
//         </DialogFooter>
//       </DialogContent>
//     </Dialog>
//   );
// };

// export const MonitoringAlerts = () => {
//   const { projectId } = useParams();
//   const [project, setProject] = useState(null);
//   const [activeTab, setActiveTab] = useState('alerts');
//   const [signals, setSignals] = useState([]);
//   const [loading, setLoading] = useState(true);

//   // Fetch project from backend
//   useEffect(() => {
//     const fetchProject = async () => {
//       try {
//         const data = await apiService.getProject(projectId);
//         setProject(data);
//       } catch (err) {
//         console.error('Failed to fetch project:', err);
//       }
//     };
//     fetchProject();
//   }, [projectId]);

//   // Fetch signals from backend
//   useEffect(() => {
//     const fetchSignals = async () => {
//       try {
//         setLoading(true);
//         const data = await apiService.getSignals(50);
//         setSignals(data);
//       } catch (error) {
//         console.error('Failed to fetch signals:', error);
//         toast.error('Failed to load signals');
//       } finally {
//         setLoading(false);
//       }
//     };
//     fetchSignals();
//   }, [projectId]);

//   // Mock history data
//   const alertHistory = [
//     { id: 'hist_001', title: 'Patent Application Detected', date: '2025-02-01', action: 'Dismissed', entity: 'TechCorp AI' },
//     { id: 'hist_002', title: 'New Research Publication', date: '2025-01-28', action: 'Reviewed', entity: 'MIT' },
//     { id: 'hist_003', title: 'Competitor Filing', date: '2025-01-25', action: 'Task Created', entity: 'Google' },
//   ];

//   if (!project) return null;

//   return (
//     <div className="p-8 space-y-6">
//       {/* Header */}
//       <div className="flex items-center justify-between">
//         <div>
//           <h1 className="text-2xl font-semibold text-foreground">Monitoring & Alerts</h1>
//           <p className="text-sm text-muted-foreground mt-1">Track new patents, publications, and competitive activity</p>
//         </div>
//         <CreateWatchRuleDialog
//           trigger={
//             <Button data-testid="create-watch-rule-main-btn" className="bg-primary text-white hover:bg-primary-hover">
//               <Plus className="w-4 h-4 mr-2" />
//               Create Watch Rule
//             </Button>
//           }
//         />
//       </div>

//       {/* Alert Stats */}
//       <div className="grid grid-cols-4 gap-6">
//         <div className="bg-white border border-border rounded-lg shadow-card p-6">
//           <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Active Alerts</div>
//           <div className="text-3xl font-bold text-foreground">{signals.filter(s => s.status === 'new').length}</div>
//         </div>
//         <div className="bg-white border border-border rounded-lg shadow-card p-6">
//           <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Watch Rules</div>
//           <div className="text-3xl font-bold text-foreground">{mockWatchRules.length}</div>
//         </div>
//         <div className="bg-white border border-border rounded-lg shadow-card p-6">
//           <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">High Impact</div>
//           <div className="text-3xl font-bold text-foreground">{signals.filter(s => s.impact === 'high').length}</div>
//         </div>
//         <div className="bg-white border border-border rounded-lg shadow-card p-6">
//           <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">This Week</div>
//           <div className="text-3xl font-bold text-foreground">{signals.length}</div>
//         </div>
//       </div>

//       <div className="bg-white border border-border rounded-lg shadow-card">
//         <Tabs value={activeTab} onValueChange={setActiveTab}>
//           <div className="border-b border-border px-6 pt-4">
//             <TabsList className="bg-transparent">
//               <TabsTrigger value="alerts" data-testid="tab-alerts" className="data-[state=active]:border-primary">
//                 <AlertCircle className="w-4 h-4 mr-2" />
//                 Alerts ({signals.length})
//               </TabsTrigger>
//               <TabsTrigger value="rules" data-testid="tab-rules" className="data-[state=active]:border-primary">
//                 <Bell className="w-4 h-4 mr-2" />
//                 Watch Rules ({mockWatchRules.length})
//               </TabsTrigger>
//               <TabsTrigger value="history" data-testid="tab-history" className="data-[state=active]:border-primary">
//                 <History className="w-4 h-4 mr-2" />
//                 History ({alertHistory.length})
//               </TabsTrigger>
//             </TabsList>
//           </div>

//           <div className="p-6">
//             {/* Alerts Tab */}
//             <TabsContent value="alerts" className="mt-0">
//               {loading ? (
//                 <div className="flex items-center justify-center py-8">
//                   <Loader2 className="w-6 h-6 animate-spin text-primary" />
//                   <span className="ml-2 text-muted-foreground">Loading alerts...</span>
//                 </div>
//               ) : (
//                 <div className="space-y-4">
//                   {signals.map((signal) => (
//                     <div key={signal.signal_id} className="border border-border rounded-lg p-4" data-testid={`signal-${signal.signal_id}`}>
//                       <div className="flex items-start justify-between mb-3">
//                         <div className="flex-1">
//                           <div className="flex items-center gap-2 mb-2">
//                             <AlertCircle className={`w-4 h-4 ${signal.impact === 'high' ? 'text-danger' :
//                                 signal.impact === 'medium' ? 'text-warning' :
//                                   'text-muted-foreground'
//                               }`} />
//                             <h3 className="text-base font-semibold text-foreground">{signal.title}</h3>
//                             <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${getImpactColor(signal.impact)}`}>
//                               {signal.impact} impact
//                             </span>
//                           </div>
//                           <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
//                             <span className="font-medium text-foreground">{signal.entity}</span>
//                             <span>{signal.date}</span>
//                             <span className="capitalize">{signal.type.replace('_', ' ')}</span>
//                           </div>
//                           <p className="text-sm text-foreground mb-3">{signal.summary}</p>
//                         </div>
//                       </div>

//                       <div className="flex items-center justify-between pt-3 border-t border-border">
//                         <div className="text-sm text-primary font-medium">
//                           Recommended: {signal.recommended_action}
//                         </div>
//                         <div className="flex gap-2">
//                           <Button
//                             size="sm"
//                             variant="outline"
//                             data-testid={`dismiss-${signal.signal_id}`}
//                             onClick={() => toast.info('Alert dismissed', { description: 'This alert has been marked as reviewed' })}
//                           >
//                             Dismiss
//                           </Button>
//                           <Button
//                             size="sm"
//                             className="bg-primary text-white hover:bg-primary-hover"
//                             data-testid={`act-on-${signal.signal_id}`}
//                             onClick={() => toast.success('Action initiated!', { description: `Creating task for: ${signal.title}` })}
//                           >
//                             Take Action
//                           </Button>
//                         </div>
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               )}
//             </TabsContent>

//             {/* Watch Rules Tab */}
//             <TabsContent value="rules" className="mt-0">
//               <div className="grid grid-cols-2 gap-4">
//                 {mockWatchRules.map((rule) => (
//                   <div key={rule.rule_id} className="border border-border rounded-lg p-4" data-testid={`watch-rule-${rule.rule_id}`}>
//                     <div className="flex items-start justify-between mb-3">
//                       <div className="flex items-center gap-2">
//                         <Bell className="w-4 h-4 text-primary" />
//                         <h4 className="text-sm font-semibold text-foreground">Rule #{rule.rule_id.split('_')[1]}</h4>
//                       </div>
//                       <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold bg-success-bg text-success">
//                         Active
//                       </span>
//                     </div>

//                     <div className="space-y-2 text-xs">
//                       <div>
//                         <span className="text-muted-foreground">Entities:</span>
//                         <div className="flex flex-wrap gap-1 mt-1">
//                           {rule.entities.map((entity, idx) => (
//                             <span key={idx} className="inline-flex items-center rounded px-1.5 py-0.5 bg-muted text-foreground">
//                               {entity}
//                             </span>
//                           ))}
//                         </div>
//                       </div>
//                       <div>
//                         <span className="text-muted-foreground">Keywords:</span>
//                         <div className="flex flex-wrap gap-1 mt-1">
//                           {rule.keywords.map((kw, idx) => (
//                             <span key={idx} className="inline-flex items-center rounded px-1.5 py-0.5 bg-primary-light text-primary">
//                               {kw}
//                             </span>
//                           ))}
//                         </div>
//                       </div>
//                       <div>
//                         <span className="text-muted-foreground">Frequency:</span>
//                         <span className="ml-1 text-foreground capitalize">{rule.frequency}</span>
//                       </div>
//                     </div>

//                     <div className="flex gap-2 mt-3">
//                       <Button size="sm" variant="outline" className="flex-1" data-testid={`edit-rule-${rule.rule_id}`}>
//                         Edit
//                       </Button>
//                       <Button size="sm" variant="outline" className="flex-1" data-testid={`delete-rule-${rule.rule_id}`}>
//                         Delete
//                       </Button>
//                     </div>
//                   </div>
//                 ))}
//               </div>
//             </TabsContent>

//             {/* History Tab */}
//             <TabsContent value="history" className="mt-0">
//               <div className="space-y-3">
//                 {alertHistory.map((item) => (
//                   <div key={item.id} className="border border-border rounded-lg p-4 flex items-center justify-between" data-testid={`history-${item.id}`}>
//                     <div className="flex items-center gap-4">
//                       <History className="w-5 h-5 text-muted-foreground" />
//                       <div>
//                         <h4 className="text-sm font-semibold text-foreground">{item.title}</h4>
//                         <div className="flex items-center gap-3 text-xs text-muted-foreground">
//                           <span>{item.entity}</span>
//                           <span>{item.date}</span>
//                         </div>
//                       </div>
//                     </div>
//                     <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${item.action === 'Dismissed' ? 'bg-muted text-muted-foreground' :
//                         item.action === 'Reviewed' ? 'bg-primary-light text-primary' :
//                           'bg-success-bg text-success'
//                       }`}>
//                       {item.action}
//                     </span>
//                   </div>
//                 ))}
//               </div>
//             </TabsContent>
//           </div>
//         </Tabs>
//       </div>
//     </div>
//   );
// };


import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Bell, Plus, AlertCircle, History, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import apiService from '@/services/api';

const getImpactColor = (impact) => {
  if (impact === 'high') return 'bg-danger-bg text-danger';
  if (impact === 'medium') return 'bg-warning-bg text-warning';
  return 'bg-muted text-muted-foreground';
};

const CreateWatchRuleDialog = ({ trigger, projectId, onCreated }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ entities: '', keywords: '', frequency: 'daily' });

  const handleCreate = async () => {
    try {
      setLoading(true);
      await apiService.createWatchRule({
        project_id: projectId,
        entities: formData.entities.split(',').map(e => e.trim()).filter(Boolean),
        keywords: formData.keywords.split(',').map(k => k.trim()).filter(Boolean),
        frequency: formData.frequency,
      });
      toast.success('Watch rule created!');
      setOpen(false);
      setFormData({ entities: '', keywords: '', frequency: 'daily' });
      onCreated?.();
    } catch (err) {
      toast.error('Failed to create watch rule');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Create Watch Rule</DialogTitle></DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Entities to Monitor</Label>
            <Input
              placeholder="e.g., OpenAI, Google (comma separated)"
              value={formData.entities}
              onChange={(e) => setFormData({ ...formData, entities: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Keywords</Label>
            <Input
              placeholder="e.g., AI safety, guardrails (comma separated)"
              value={formData.keywords}
              onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Notification Frequency</Label>
            <select
              className="w-full border rounded-md px-3 py-2"
              value={formData.frequency}
              onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
            >
              <option value="realtime">Real-time</option>
              <option value="daily">Daily Digest</option>
              <option value="weekly">Weekly Summary</option>
            </select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate} className="bg-primary text-white" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Create Rule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const MonitoringAlerts = () => {
  const { projectId } = useParams();
  const [activeTab, setActiveTab] = useState('alerts');
  const [signals, setSignals] = useState([]);
  const [watchRules, setWatchRules] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSignals = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiService.getSignals(50, projectId);
      setSignals(data);
    } catch (err) {
      toast.error('Failed to load signals');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const fetchWatchRules = useCallback(async () => {
    try {
      const data = await apiService.getWatchRules(projectId);
      setWatchRules(data);
    } catch (err) {
      console.error('Failed to load watch rules:', err);
    }
  }, [projectId]);

  useEffect(() => {
    fetchSignals();
    fetchWatchRules();
  }, [fetchSignals, fetchWatchRules]);

  const handleDismiss = async (signalId) => {
    try {
      await apiService.updateSignalStatus(signalId, 'dismissed');
      setSignals(prev => prev.map(s => s.signal_id === signalId ? { ...s, status: 'dismissed' } : s));
      toast.info('Alert dismissed');
    } catch {
      toast.error('Failed to dismiss alert');
    }
  };

  const handleTakeAction = async (signalId, title) => {
    try {
      await apiService.updateSignalStatus(signalId, 'reviewed');
      setSignals(prev => prev.map(s => s.signal_id === signalId ? { ...s, status: 'reviewed' } : s));
      toast.success('Action initiated!', { description: `Creating task for: ${title}` });
    } catch {
      toast.error('Failed to update signal');
    }
  };

  const handleDeleteRule = async (ruleId) => {
    try {
      await apiService.deleteWatchRule(ruleId);
      setWatchRules(prev => prev.filter(r => r.rule_id !== ruleId));
      toast.success('Watch rule deleted');
    } catch {
      toast.error('Failed to delete rule');
    }
  };

  const activeSignals = signals.filter(s => s.status === 'new');
  const highImpact = signals.filter(s => s.impact === 'high');

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Monitoring & Alerts</h1>
          <p className="text-sm text-muted-foreground mt-1">Track new patents, publications, and competitive activity</p>
        </div>
        <CreateWatchRuleDialog
          projectId={projectId}
          onCreated={fetchWatchRules}
          trigger={
            <Button className="bg-primary text-white hover:bg-primary-hover">
              <Plus className="w-4 h-4 mr-2" /> Create Watch Rule
            </Button>
          }
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-6">
        {[
          { label: 'Active Alerts', value: activeSignals.length },
          { label: 'Watch Rules', value: watchRules.length },
          { label: 'High Impact', value: highImpact.length },
          { label: 'This Week', value: signals.length },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white border border-border rounded-lg shadow-card p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">{label}</div>
            <div className="text-3xl font-bold text-foreground">{value}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-border rounded-lg shadow-card">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="border-b border-border px-6 pt-4">
            <TabsList className="bg-transparent">
              <TabsTrigger value="alerts"><AlertCircle className="w-4 h-4 mr-2" />Alerts ({signals.length})</TabsTrigger>
              <TabsTrigger value="rules"><Bell className="w-4 h-4 mr-2" />Watch Rules ({watchRules.length})</TabsTrigger>
              <TabsTrigger value="history"><History className="w-4 h-4 mr-2" />History</TabsTrigger>
            </TabsList>
          </div>

          <div className="p-6">
            {/* Alerts Tab */}
            <TabsContent value="alerts" className="mt-0">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span className="ml-2 text-muted-foreground">Loading alerts...</span>
                </div>
              ) : signals.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No signals yet. Run an agent to generate alerts.</p>
              ) : (
                <div className="space-y-4">
                  {signals.map((signal) => (
                    <div key={signal.signal_id} className={`border rounded-lg p-4 ${signal.status === 'dismissed' ? 'opacity-50' : ''}`}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <AlertCircle className={`w-4 h-4 ${signal.impact === 'high' ? 'text-danger' : signal.impact === 'medium' ? 'text-warning' : 'text-muted-foreground'}`} />
                            <h3 className="text-base font-semibold text-foreground">{signal.title}</h3>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${getImpactColor(signal.impact)}`}>
                              {signal.impact} impact
                            </span>
                            <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs bg-muted text-muted-foreground capitalize">
                              {signal.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                            <span className="font-medium text-foreground">{signal.entity}</span>
                            <span>{signal.date}</span>
                            <span className="capitalize">{signal.type?.replace('_', ' ')}</span>
                          </div>
                          <p className="text-sm text-foreground mb-3">{signal.summary}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-border">
                        <div className="text-sm text-primary font-medium">Recommended: {signal.recommended_action}</div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => handleDismiss(signal.signal_id)} disabled={signal.status === 'dismissed'}>
                            Dismiss
                          </Button>
                          <Button size="sm" className="bg-primary text-white hover:bg-primary-hover" onClick={() => handleTakeAction(signal.signal_id, signal.title)} disabled={signal.status !== 'new'}>
                            Take Action
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Watch Rules Tab */}
            <TabsContent value="rules" className="mt-0">
              {watchRules.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No watch rules yet. Create one to start monitoring.</p>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {watchRules.map((rule) => (
                    <div key={rule.rule_id} className="border border-border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-primary" />
                          <h4 className="text-sm font-semibold text-foreground">Rule #{rule.rule_id.split('_')[1]}</h4>
                        </div>
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold bg-success-bg text-success">Active</span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div>
                          <span className="text-muted-foreground">Entities:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {rule.entities.map((e, i) => <span key={i} className="rounded px-1.5 py-0.5 bg-muted text-foreground">{e}</span>)}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Keywords:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {rule.keywords.map((k, i) => <span key={i} className="rounded px-1.5 py-0.5 bg-primary-light text-primary">{k}</span>)}
                          </div>
                        </div>
                        <div><span className="text-muted-foreground">Frequency:</span> <span className="capitalize">{rule.frequency}</span></div>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <Button size="sm" variant="outline" className="flex-1">Edit</Button>
                        <Button size="sm" variant="outline" className="flex-1" onClick={() => handleDeleteRule(rule.rule_id)}>
                          <Trash2 className="w-3 h-3 mr-1" /> Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="history" className="mt-0">
              <div className="space-y-3">
                {signals.filter(s => s.status !== 'new').length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No reviewed or dismissed alerts yet.</p>
                ) : (
                  signals.filter(s => s.status !== 'new').map((s) => (
                    <div key={s.signal_id} className="border border-border rounded-lg p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <History className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <h4 className="text-sm font-semibold text-foreground">{s.title}</h4>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span>{s.entity}</span>
                            <span>{s.date}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${s.status === 'dismissed' ? 'bg-muted text-muted-foreground' : 'bg-success-bg text-success'}`}>
                        {s.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
};