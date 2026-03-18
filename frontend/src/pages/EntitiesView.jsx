import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Building2, ExternalLink, GraduationCap, User, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import apiService from '@/services/api';

export const EntitiesView = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projectData, entitiesData] = await Promise.all([
          apiService.getProject(projectId),
          apiService.getEntities(projectId)
        ]);
        setProject(projectData);
        setEntities(entitiesData);
      } catch (err) {
        console.error('Failed to fetch entities:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [projectId]);

  const companies = entities.filter(e => e.type === 'company');
  const universities = entities.filter(e => e.type === 'university');
  const individuals = entities.filter(e => e.type === 'individual');

  const getFilteredEntities = () => {
    switch (activeTab) {
      case 'companies': return companies;
      case 'universities': return universities;
      case 'individuals': return individuals;
      default: return entities;
    }
  };

  const getEntityIcon = (type) => {
    switch (type) {
      case 'university': return <GraduationCap className="w-6 h-6 text-primary" />;
      case 'individual': return <User className="w-6 h-6 text-primary" />;
      default: return <Building2 className="w-6 h-6 text-primary" />;
    }
  };

  if (loading) return (
    <div className="p-8 flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <span className="ml-3 text-muted-foreground">Loading...</span>
    </div>
  );
  if (!project) return null;

  const filtered = getFilteredEntities();

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Entities & Key Players</h1>
          <p className="text-sm text-muted-foreground mt-1">Companies, universities, and individuals in the IP landscape</p>
        </div>
        <Button className="bg-primary text-white hover:bg-primary-hover" data-testid="add-entity-btn">
          Add Entity
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-6">
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Companies</div>
          <div className="text-3xl font-bold text-foreground">{companies.length}</div>
        </div>
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Universities</div>
          <div className="text-3xl font-bold text-foreground">{universities.length}</div>
        </div>
        <div className="bg-white border border-border rounded-lg shadow-card p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Individuals</div>
          <div className="text-3xl font-bold text-foreground">{individuals.length}</div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All ({entities.length})</TabsTrigger>
          <TabsTrigger value="companies">Companies ({companies.length})</TabsTrigger>
          <TabsTrigger value="universities">Universities ({universities.length})</TabsTrigger>
          <TabsTrigger value="individuals">Individuals ({individuals.length})</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab}>
          {filtered.length === 0 ? (
            <div className="bg-white border border-border rounded-lg shadow-card p-12 text-center text-muted-foreground">
              <Building2 className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p className="font-medium mb-1">No entities yet</p>
              <p className="text-sm">Run the <strong>Find Partners</strong> agent from the Agents panel to automatically discover companies, universities, and key players relevant to this project.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 mt-4">
              {filtered.map((entity) => (
                <div key={entity.entity_id} className="bg-white border border-border rounded-lg shadow-card p-6" data-testid={`entity-${entity.entity_id}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center flex-shrink-0">
                        {getEntityIcon(entity.type)}
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-foreground">{entity.name}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs capitalize text-muted-foreground">{entity.type}</span>
                          {entity.hq && <span className="text-xs text-muted-foreground">· {entity.hq}</span>}
                          {entity.portfolio_size > 0 && (
                            <span className="text-xs text-muted-foreground">· {entity.portfolio_size} patents</span>
                          )}
                        </div>
                        {entity.top_domains && entity.top_domains.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {entity.top_domains.map((domain, i) => (
                              <span key={i} className="text-xs bg-muted text-muted-foreground rounded px-2 py-0.5">{domain}</span>
                            ))}
                          </div>
                        )}
                        {entity.partnership_rationale && (
                          <p className="text-sm text-muted-foreground mt-2">{entity.partnership_rationale}</p>
                        )}
                        {entity.key_people && entity.key_people.length > 0 && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Key people: {entity.key_people.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                    {entity.website && (
                      <a href={entity.website} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" data-testid={`view-entity-${entity.entity_id}`}>
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};