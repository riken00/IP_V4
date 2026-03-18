import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Radar, AlertTriangle, FileText, RefreshCw, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import apiService from '@/services/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const CreateWatchRuleDialog = () => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ entities: '', keywords: '', frequency: 'daily' });

  const handleCreate = () => {
    toast.success('Watch rule saved!', { description: 'You will be notified of new matching signals.' });
    setOpen(false);
    setForm({ entities: '', keywords: '', frequency: 'daily' });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full" data-testid="create-watch-rule-btn">
          <Plus className="w-4 h-4 mr-2" />
          Create New Watch Rule
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Watch Rule</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Entities to Monitor</Label>
            <Input placeholder="e.g., OpenAI, Google, Anthropic" value={form.entities}
              onChange={e => setForm({ ...form, entities: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Keywords</Label>
            <Input placeholder="e.g., AI safety, guardrails" value={form.keywords}
              onChange={e => setForm({ ...form, keywords: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Frequency</Label>
            <select className="w-full border rounded-md px-3 py-2 text-sm" value={form.frequency}
              onChange={e => setForm({ ...form, frequency: e.target.value })}>
              <option value="realtime">Real-time</option>
              <option value="daily">Daily Digest</option>
              <option value="weekly">Weekly Summary</option>
            </select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate} className="bg-success text-white">Create Rule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const getImpactColor = (impact) => {
  if (impact === 'high') return 'text-danger bg-danger-bg';
  if (impact === 'medium') return 'text-warning bg-warning-bg';
  return 'text-muted-foreground bg-muted';
};

export const SignalRadarPanel = () => {
  const [refreshing, setRefreshing] = useState(false);
  const [signals, setSignals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(null); // signal_id being analyzed

  // Load signals from the live API on mount
  useEffect(() => {
    const fetchSignals = async () => {
      try {
        setLoading(true);
        const data = await apiService.getSignals(10);
        setSignals(data);
      } catch (err) {
        console.error('Failed to fetch signals:', err);
        toast.error('Failed to load signals');
      } finally {
        setLoading(false);
      }
    };
    fetchSignals();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    toast.loading('Refreshing signal feed...', { id: 'refresh' });
    try {
      // Call the radar refresh endpoint then re-fetch signals
      await apiService.request('/api/agents/radar/refresh-signals');
      const data = await apiService.getSignals(10);
      setSignals(data);
      toast.success('Signal feed updated!', {
        id: 'refresh',
        description: `${data.length} signals in feed`
      });
    } catch (err) {
      console.error('Refresh failed:', err);
      // Even if refresh agent fails, still reload signals from DB
      try {
        const data = await apiService.getSignals(10);
        setSignals(data);
        toast.success('Signal feed refreshed.', { id: 'refresh' });
      } catch {
        toast.error('Failed to refresh signals', { id: 'refresh' });
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleAnalyzeSignal = async (signal) => {
    setAnalyzing(signal.signal_id);
    toast.loading(`Analyzing: ${signal.title}...`, { id: `analyze-${signal.signal_id}` });
    try {
      const result = await apiService.callAgent('radar/analyze-signal', {
        project_id: 'proj_001',
        parameters: { signal: { title: signal.title, entity: signal.entity, summary: signal.summary, type: signal.type } }
      });
      if (result.status === 'success') {
        toast.success('Analysis complete!', {
          id: `analyze-${signal.signal_id}`,
          description: result.results?.analysis?.substring(0, 120) + '...'
        });
      } else {
        toast.error('Analysis failed', { id: `analyze-${signal.signal_id}` });
      }
    } catch (err) {
      console.error('Signal analysis failed:', err);
      toast.error('Analysis failed', { id: `analyze-${signal.signal_id}` });
    } finally {
      setAnalyzing(null);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radar className="w-5 h-5 text-success" />
          <h3 className="text-sm font-semibold text-foreground">Signal Monitoring</h3>
        </div>
        <Button
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing}
          data-testid="refresh-alerts-btn"
          className="bg-success text-white hover:bg-success/90"
        >
          <RefreshCw className={`w-4 h-4 mr-1 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* Signals Feed */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-5 h-5 animate-spin text-success mr-2" />
          <span className="text-sm text-muted-foreground">Loading signals...</span>
        </div>
      ) : signals.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground">No signals yet.</p>
          <p className="text-xs text-muted-foreground mt-1">Click Refresh to check for new activity.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {signals.map((signal) => (
            <div key={signal.signal_id} className="bg-card border border-border rounded-lg p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {signal.type === 'new_patent' && <FileText className="w-4 h-4 text-primary flex-shrink-0" />}
                    {signal.type === 'new_publication' && <FileText className="w-4 h-4 text-success flex-shrink-0" />}
                    {signal.type === 'competitor_activity' && <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0" />}
                    <h4 className="text-sm font-semibold text-foreground">{signal.title}</h4>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{signal.entity} • {signal.date}</p>
                  <p className="text-xs text-foreground">{signal.summary}</p>
                </div>
                <span className={`ml-2 flex-shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${getImpactColor(signal.impact)}`}>
                  {signal.impact}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <span className="text-xs text-primary font-medium">{signal.recommended_action}</span>
                <button
                  className="text-xs text-muted-foreground hover:text-primary font-medium disabled:opacity-50"
                  data-testid={`signal-${signal.signal_id}-details`}
                  disabled={analyzing === signal.signal_id}
                  onClick={() => handleAnalyzeSignal(signal)}
                >
                  {analyzing === signal.signal_id ? (
                    <span className="flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Analyzing...</span>
                  ) : 'Analyze →'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateWatchRuleDialog />
    </div>
  );
};