import { useState, useEffect } from 'react';
import { Outlet, useParams } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { ProjectHealthStrip } from './ProjectHealthStrip';
import { AgentPanel, AgentPanelTrigger } from './AgentPanel';
import { IPResearchPanel } from './AgentWidgets/IPResearchPanel';
import { MrZPanel } from './AgentWidgets/MrZPanel';
import { SignalRadarPanel } from './AgentWidgets/SignalRadarPanel';
import { ScoutingPanel } from './AgentWidgets/ScoutingPanel';

export const Layout = () => {
  const [isAgentPanelOpen, setIsAgentPanelOpen] = useState(false);
  const [activeAgent, setActiveAgent] = useState('ip_research');
  const { projectId } = useParams();

  useEffect(() => {
    const handleOpen = () => setIsAgentPanelOpen(true);
    window.addEventListener('open-agent-panel', handleOpen);
    return () => window.removeEventListener('open-agent-panel', handleOpen);
  }, []);

  const renderAgentContent = () => {
    switch (activeAgent) {
      case 'ip_research':
        return <IPResearchPanel />;
      case 'mr_z':
        return <MrZPanel />;
      case 'signal_radar':
        return <SignalRadarPanel />;
      case 'scouting':
        return <ScoutingPanel />;
      default:
        return <IPResearchPanel />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />

      <div className="ml-64">
        {projectId && <ProjectHealthStrip />}

        <main className="min-h-screen">
          <Outlet />
        </main>
      </div>

      <AgentPanelTrigger onClick={() => setIsAgentPanelOpen(true)} />

      <AgentPanel
        isOpen={isAgentPanelOpen}
        onClose={() => setIsAgentPanelOpen(false)}
        activeAgent={activeAgent}
        onAgentChange={setActiveAgent}
      >
        {renderAgentContent()}
      </AgentPanel>
    </div>
  );
};