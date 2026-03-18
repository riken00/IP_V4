import { X, ChevronRight, Bot, TrendingUp, Radar, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const agentTypes = [
  { id: 'ip_research', name: 'IP/Research Agent', icon: Bot, color: 'text-primary' },
  { id: 'mr_z', name: 'Mr. Z (Strategy)', icon: TrendingUp, color: 'text-warning' },
  { id: 'signal_radar', name: 'Signal Radar', icon: Radar, color: 'text-success' },
  { id: 'scouting', name: 'Scouting Agent', icon: Users, color: 'text-purple-600' },
];

export const AgentPanel = ({ isOpen, onClose, activeAgent = 'ip_research', onAgentChange, children }) => {
  const handleAgentChange = (agentId) => {
    if (onAgentChange) {
      onAgentChange(agentId);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 z-40"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-[480px] bg-white border-l border-border shadow-xl z-50 flex flex-col"
            data-testid="agent-panel"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">Agent Center</h2>
              </div>
              <button
                onClick={onClose}
                data-testid="close-agent-panel"
                className="p-1 hover:bg-gray-100 rounded transition-colors"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            {/* Agent Selector */}
            <div className="border-b border-border">
              <div className="flex">
                {agentTypes.map((agent) => (
                  <button
                    key={agent.id}
                    onClick={() => handleAgentChange(agent.id)}
                    data-testid={`agent-tab-${agent.id}`}
                    className={`
                      flex-1 flex items-center justify-center gap-2 px-4 py-3 text-xs font-medium transition-colors border-b-2
                      ${activeAgent === agent.id 
                        ? 'border-primary text-primary bg-primary-light/30' 
                        : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-gray-50'
                      }
                    `}
                  >
                    <agent.icon className={`w-4 h-4 ${activeAgent === agent.id ? agent.color : ''}`} />
                  </button>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export const AgentPanelTrigger = ({ onClick }) => {
  return (
    <button
      onClick={onClick}
      data-testid="open-agent-panel"
      className="fixed right-0 top-1/2 -translate-y-1/2 bg-primary text-white px-3 py-8 rounded-l-lg shadow-lg hover:bg-primary-hover transition-colors z-30 flex flex-col items-center justify-center gap-2"
    >
      <Bot className="w-5 h-5" />
      <span className="text-xs font-semibold [writing-mode:vertical-lr]">AGENTS</span>
    </button>
  );
};