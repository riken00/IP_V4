import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { Layout } from "@/components/Layout";
import { Dashboard } from "@/pages/Dashboard";
import { ProjectsList } from "@/pages/ProjectsList";
import { CreateProject } from "@/pages/CreateProject";
import { ProjectOverview } from "@/pages/ProjectOverview";
import { ScopeTaxonomy } from "@/pages/ScopeTaxonomy";
import { LandscapeExplorer } from "@/pages/LandscapeExplorer";
import { EvidencePackBuilder } from "@/pages/EvidencePackBuilder";
import { NoveltyScreening } from "@/pages/NoveltyScreening";
import { FTOTriage } from "@/pages/FTOTriage";
import { StandardsBrief } from "@/pages/StandardsBrief";
import { EntitiesView } from "@/pages/EntitiesView";
import { MonitoringAlerts } from "@/pages/MonitoringAlerts";
import { GateDecisions } from "@/pages/GateDecisions";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/ip" replace />} />
          <Route path="/ip" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="projects" element={<ProjectsList />} />
            <Route path="projects/new" element={<CreateProject />} />
            <Route path="projects/:projectId" element={<ProjectOverview />} />
            <Route path="projects/:projectId/scope" element={<ScopeTaxonomy />} />
            <Route path="projects/:projectId/landscape" element={<LandscapeExplorer />} />
            <Route path="projects/:projectId/evidence-pack" element={<EvidencePackBuilder />} />
            <Route path="projects/:projectId/novelty" element={<NoveltyScreening />} />
            <Route path="projects/:projectId/fto" element={<FTOTriage />} />
            <Route path="projects/:projectId/standards" element={<StandardsBrief />} />
            <Route path="projects/:projectId/entities" element={<EntitiesView />} />
            <Route path="projects/:projectId/monitoring" element={<MonitoringAlerts />} />
            <Route path="projects/:projectId/decisions" element={<GateDecisions />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;