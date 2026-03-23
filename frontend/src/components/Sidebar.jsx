import { Link, useLocation, useParams } from 'react-router-dom';
import { Home, FolderKanban, Map, FileText, Sparkles, Shield, BookOpen, Building2, Bell, CheckCircle2 } from 'lucide-react';

const globalNavigationItems = [
  { name: 'Dashboard', icon: Home, path: '/ip', testId: 'nav-dashboard', global: true },
  { name: 'Projects', icon: FolderKanban, path: '/ip/projects', testId: 'nav-projects', global: true },
];

const projectNavigationItems = [
  { name: 'Project Overview', icon: FolderKanban, pathSuffix: '', testId: 'nav-project-overview' },
  { name: 'IP Landscape', icon: Map, pathSuffix: '/landscape', testId: 'nav-landscape' },
  { name: 'Evidence', icon: FileText, pathSuffix: '/evidence-pack', testId: 'nav-evidence' },
  { name: 'Novelty', icon: Sparkles, pathSuffix: '/novelty', testId: 'nav-novelty' },
  { name: 'FTO', icon: Shield, pathSuffix: '/fto', testId: 'nav-fto' },
  { name: 'Standards', icon: BookOpen, pathSuffix: '/standards', testId: 'nav-standards' },
  { name: 'Entities', icon: Building2, pathSuffix: '/entities', testId: 'nav-entities' },
  { name: 'Monitoring', icon: Bell, pathSuffix: '/monitoring', testId: 'nav-monitoring' },
  { name: 'Decisions', icon: CheckCircle2, pathSuffix: '/decisions', testId: 'nav-decisions' },
];

export const Sidebar = () => {
  const location = useLocation();

  // Extract project ID from current path
  const pathMatch = location.pathname.match(/\/ip\/projects\/([^\/]+)/);
  const currentProjectId = pathMatch ? pathMatch[1] : null;

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-sidebar border-r border-border z-30 flex flex-col">
      {/* Logo */}
      <div className="h-16 flex items-center px-4 border-b border-border">
        <img
          src="/trakintel-logo.png"
          alt="TrakIntel – Intelligence Simplified"
          className="h-10 w-auto object-contain"
        />
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <ul className="space-y-1">
          {/* Global Navigation */}
          {globalNavigationItems.map((item) => {
            const isActive = location.pathname === item.path;

            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  data-testid={item.testId}
                  className={`
                    flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors
                    ${isActive
                      ? 'bg-primary-light text-primary'
                      : 'text-secondary hover:bg-gray-100'
                    }
                  `}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}

          {/* Project-Specific Navigation */}
          {currentProjectId && (
            <>
              <li className="px-3 py-2 mt-4 mb-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Project Tools
                </div>
              </li>
              {projectNavigationItems.map((item) => {
                const fullPath = `/ip/projects/${currentProjectId}${item.pathSuffix}`;
                const isActive = location.pathname === fullPath;

                return (
                  <li key={item.pathSuffix}>
                    <Link
                      to={fullPath}
                      data-testid={item.testId}
                      className={`
                        flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors
                        ${isActive
                          ? 'bg-primary-light text-primary'
                          : 'text-secondary hover:bg-gray-100'
                        }
                      `}
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </>
          )}

          {/* Message when no project selected */}
          {!currentProjectId && (
            <li className="px-3 py-4 mt-4">
              <div className="text-xs text-muted-foreground text-center">
                Select a project to access tools
              </div>
            </li>
          )}
        </ul>
      </nav>

      {/* Footer
      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-light flex items-center justify-center">
            <span className="text-xs font-semibold text-primary">SC</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground truncate">Sarah Chen</p>
            <p className="text-[10px] text-muted-foreground">IP Lead</p>
          </div>
        </div>
      </div> */}
    </div>
  );
};