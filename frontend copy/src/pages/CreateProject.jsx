import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ChevronLeft, ChevronRight, Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import apiService from '@/services/api';

const steps = [
  { id: 1, name: 'Domain & Objectives' },
  { id: 2, name: 'Scope Definition' },
  { id: 3, name: 'Source Selection' },
  { id: 4, name: 'Review & Create' },
];

export const CreateProject = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    domain: '',
    objectives: '',
    keywords: '',
    exclusions: '',
    geographies: [],
    timeRange: '2019-2025',
    sources: ['patents', 'publications'],
    lead: '',
    analyst: ''
  });

  const handleNext = () => {
    if (currentStep < 4) setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const handleCreate = async () => {
    if (!formData.name || !formData.domain || !formData.objectives) {
      toast.error('Please fill in Project Name, Domain, and Objectives before creating.');
      return;
    }
    try {
      setCreating(true);
      const payload = {
        name: formData.name,
        domain: formData.domain,
        objectives: formData.objectives,
        scope_keywords: formData.keywords ? formData.keywords.split(',').map(k => k.trim()).filter(Boolean) : [],
        exclusions: formData.exclusions ? formData.exclusions.split(',').map(e => e.trim()).filter(Boolean) : [],
        geographies: formData.geographies,
        time_range: formData.timeRange,
        owners: { lead: formData.lead || 'TBD', analyst: formData.analyst || 'TBD' },
        priority: 'medium',
      };
      const created = await apiService.createProject(payload);
      toast.success(`Project "${created.name}" created successfully!`);
      navigate(`/ip/projects/${created.project_id}`);
    } catch (err) {
      console.error('Failed to create project:', err);
      toast.error('Failed to create project. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const toggleGeography = (geo) => {
    setFormData(prev => ({
      ...prev,
      geographies: prev.geographies.includes(geo)
        ? prev.geographies.filter(g => g !== geo)
        : [...prev.geographies, geo]
    }));
  };

  const toggleSource = (source) => {
    setFormData(prev => ({
      ...prev,
      sources: prev.sources.includes(source)
        ? prev.sources.filter(s => s !== source)
        : [...prev.sources, source]
    }));
  };

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-foreground">Create New Project</h1>
          <p className="text-sm text-muted-foreground mt-1">Set up a new IP research project with AI assistance</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, idx) => (
              <div key={step.id} className="flex items-center flex-1">
                <div className="flex items-center">
                  <div className={`
                    w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-colors
                    ${currentStep > step.id ? 'bg-primary text-white' :
                      currentStep === step.id ? 'bg-primary text-white' :
                        'bg-muted text-muted-foreground'}
                  `}>
                    {currentStep > step.id ? <Check className="w-5 h-5" /> : step.id}
                  </div>
                  <div className="ml-3">
                    <div className="text-xs font-medium text-muted-foreground">Step {step.id}</div>
                    <div className={`text-sm font-semibold ${currentStep >= step.id ? 'text-foreground' : 'text-muted-foreground'
                      }`}>
                      {step.name}
                    </div>
                  </div>
                </div>
                {idx < steps.length - 1 && (
                  <div className={`flex-1 h-1 mx-4 rounded ${currentStep > step.id ? 'bg-primary' : 'bg-muted'
                    }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="bg-white border border-border rounded-lg shadow-card p-8">
          {/* Step 1: Domain & Objectives */}
          {currentStep === 1 && (
            <div className="space-y-6" data-testid="step-1">
              <div>
                <Label htmlFor="name">Project Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., AI Guardrail Systems"
                  data-testid="project-name-input"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="domain">Technology Domain *</Label>
                <Input
                  id="domain"
                  value={formData.domain}
                  onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                  placeholder="e.g., AI Safety & Compliance"
                  data-testid="domain-input"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="objectives">Research Objectives *</Label>
                <Textarea
                  id="objectives"
                  value={formData.objectives}
                  onChange={(e) => setFormData({ ...formData, objectives: e.target.value })}
                  placeholder="Describe what you want to achieve with this IP research..."
                  data-testid="objectives-input"
                  rows={4}
                  className="mt-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="lead">Project Lead</Label>
                  <Input
                    id="lead"
                    value={formData.lead}
                    onChange={(e) => setFormData({ ...formData, lead: e.target.value })}
                    placeholder="Name"
                    data-testid="lead-input"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="analyst">Analyst</Label>
                  <Input
                    id="analyst"
                    value={formData.analyst}
                    onChange={(e) => setFormData({ ...formData, analyst: e.target.value })}
                    placeholder="Name"
                    data-testid="analyst-input"
                    className="mt-2"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Scope Definition */}
          {currentStep === 2 && (
            <div className="space-y-6" data-testid="step-2">
              <div>
                <Label htmlFor="keywords">Scope Keywords *</Label>
                <Textarea
                  id="keywords"
                  value={formData.keywords}
                  onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                  placeholder="Enter keywords separated by commas (e.g., AI safety, guardrails, content moderation)"
                  data-testid="keywords-input"
                  rows={3}
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground mt-1">These keywords will guide the AI agent's search</p>
              </div>

              <div>
                <Label htmlFor="exclusions">Exclusions</Label>
                <Textarea
                  id="exclusions"
                  value={formData.exclusions}
                  onChange={(e) => setFormData({ ...formData, exclusions: e.target.value })}
                  placeholder="Terms to exclude (e.g., general machine learning, traditional filtering)"
                  data-testid="exclusions-input"
                  rows={2}
                  className="mt-2"
                />
              </div>

              <div>
                <Label>Geographies *</Label>
                <div className="grid grid-cols-4 gap-3 mt-2">
                  {['US', 'EU', 'CN', 'JP', 'KR', 'IN', 'GB', 'CA'].map(geo => (
                    <label key={geo} className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={formData.geographies.includes(geo)}
                        onCheckedChange={() => toggleGeography(geo)}
                        data-testid={`geo-${geo}`}
                      />
                      <span className="text-sm text-foreground">{geo}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="timeRange">Time Range</Label>
                <Input
                  id="timeRange"
                  value={formData.timeRange}
                  onChange={(e) => setFormData({ ...formData, timeRange: e.target.value })}
                  placeholder="e.g., 2019-2025"
                  data-testid="time-range-input"
                  className="mt-2"
                />
              </div>
            </div>
          )}

          {/* Step 3: Source Selection */}
          {currentStep === 3 && (
            <div className="space-y-6" data-testid="step-3">
              <div>
                <Label>Data Sources *</Label>
                <p className="text-sm text-muted-foreground mb-4">Select which sources the agent should search</p>
                <div className="space-y-3">
                  {[
                    { id: 'patents', label: 'Patents (USPTO, EPO, WIPO)', desc: 'Patent databases worldwide' },
                    { id: 'publications', label: 'Academic Publications', desc: 'Research papers, preprints, journals' },
                    { id: 'standards', label: 'Technical Standards', desc: 'ISO, IEC, IEEE, 3GPP standards' },
                    { id: 'grants', label: 'Research Grants', desc: 'Government and institutional grants' },
                  ].map(source => (
                    <label
                      key={source.id}
                      className="flex items-start gap-3 p-4 border border-border rounded-lg cursor-pointer hover:bg-muted/30 transition-colors"
                    >
                      <Checkbox
                        checked={formData.sources.includes(source.id)}
                        onCheckedChange={() => toggleSource(source.id)}
                        data-testid={`source-${source.id}`}
                        className="mt-1"
                      />
                      <div>
                        <div className="font-medium text-sm text-foreground">{source.label}</div>
                        <div className="text-xs text-muted-foreground mt-1">{source.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Review */}
          {currentStep === 4 && (
            <div className="space-y-6" data-testid="step-4">
              <h3 className="text-xl font-semibold text-foreground">Review Your Project</h3>

              <div className="space-y-4">
                <div className="border-b border-border pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Project Name</div>
                  <div className="text-base text-foreground">{formData.name || 'Not specified'}</div>
                </div>

                <div className="border-b border-border pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Domain</div>
                  <div className="text-base text-foreground">{formData.domain || 'Not specified'}</div>
                </div>

                <div className="border-b border-border pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Objectives</div>
                  <div className="text-base text-foreground">{formData.objectives || 'Not specified'}</div>
                </div>

                <div className="border-b border-border pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Keywords</div>
                  <div className="text-base text-foreground">{formData.keywords || 'Not specified'}</div>
                </div>

                <div className="border-b border-border pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Geographies</div>
                  <div className="text-base text-foreground">{formData.geographies.join(', ') || 'Not specified'}</div>
                </div>

                <div className="border-b border-border pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Data Sources</div>
                  <div className="text-base text-foreground capitalize">{formData.sources.join(', ')}</div>
                </div>

                <div className="border-b border-border pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Team</div>
                  <div className="text-base text-foreground">Lead: {formData.lead || 'TBD'}, Analyst: {formData.analyst || 'TBD'}</div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === 1}
              data-testid="back-btn"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>

            {currentStep < 4 ? (
              <Button
                onClick={handleNext}
                data-testid="next-btn"
                className="bg-primary text-white hover:bg-primary-hover"
              >
                Next
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleCreate}
                data-testid="create-project-submit-btn"
                className="bg-primary text-white hover:bg-primary-hover"
                disabled={creating}
              >
                {creating ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Check className="w-4 h-4 mr-2" />
                )}
                {creating ? 'Creating...' : 'Create Project'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};