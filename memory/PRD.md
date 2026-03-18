# TrakIntel - IP & Research Intelligence OS

## Original Problem Statement
Build a complete Enterprise IP/Research workflow UI for TrakIntel with:
- Enterprise UI: sidebar, top bar, main content, and agent panel
- 13 routes for complete IP workflow management
- Trust & Evidence UI for agent outputs
- Project Health Strip header
- Audit logs, comments, and versioning

## Core Objects
ResearchProject, QueryRun, PatentRecord, PublicationRecord, StandardRecord, Entity, ClaimMap, FTOIssue, EvidencePack, WatchRule, Task, Decision

## Tech Stack
- Frontend: React, React Router, Tailwind CSS, Shadcn/UI, Recharts/ECharts
- Backend: FastAPI, Pydantic, MongoDB (pymongo)
- Architecture: SPA with REST API backend

## What's Been Implemented

### Dec 2025 - Initial Scaffolding
- Full frontend with 13 pages/routes
- Interactive UI components (Sidebar, Header, AgentPanels)
- Dynamic navigation with project context
- Backend with Pydantic models and FastAPI routers
- MongoDB database seeding
- Schema documentation (SCHEMA.md)
- Frontend API service (api.js)

### Feb 2025 - CTA & Agent Center Fix
- Fixed Agent Center tabs to properly switch between agents (IP Research, MrZ, Signal Radar, Scouting)
- Added toast notifications and dialog functionality to CTA buttons:
  - FTO Page: Draft FTO Pack, Escalate to Counsel
  - Monitoring: Create Watch Rule dialog, Dismiss/Take Action buttons
  - Evidence Pack: New Pack dialog, Export button
  - Gate Decisions: Record Decision dialog
- Created ActionDialogs component for reusable task creation

### Feb 2025 - OpenAI GPT-4o Integration
- Integrated GPT-4o with all agent endpoints via emergentintegrations library
- Agent endpoints: taxonomy generation, landscape scan, novelty search, FTO analysis, patent ranking, claim mapping, prior art packs, strategy analysis, partner scouting
- Updated frontend Agent Panels (IPResearchPanel, MrZPanel, ScoutingPanel) to call real APIs
- Added general chat endpoint `/api/agents/chat`
- **Note:** Requires user's OpenAI API key in `/app/backend/.env` (OPENAI_API_KEY)

## Routes/Pages
1. `/ip` - Dashboard
2. `/ip/projects` - Projects List
3. `/ip/projects/new` - Create Project Wizard
4. `/ip/projects/:projectId` - Project Overview
5. `/ip/projects/:projectId/scope` - Scope & Taxonomy
6. `/ip/projects/:projectId/landscape` - Landscape Explorer
7. `/ip/projects/:projectId/novelty` - Novelty Screening
8. `/ip/projects/:projectId/fto` - FTO Triage
9. `/ip/projects/:projectId/standards` - Standards Brief
10. `/ip/projects/:projectId/entities` - Entities View
11. `/ip/projects/:projectId/monitoring` - Monitoring & Alerts
12. `/ip/projects/:projectId/evidence-pack` - Evidence Pack Builder
13. `/ip/projects/:projectId/decisions` - Gate Decisions

## Prioritized Backlog

### P0 - Critical
- [ ] Wire up frontend to backend APIs (replace mock data)

### P1 - High Priority
- [ ] Implement mutation logic (POST/PUT/DELETE)
- [ ] Add loading and error states for API calls

### P2 - Medium Priority
- [ ] Implement Agent API logic (connect to user's custom APIs)
- [ ] User authentication layer

### P3 - Future
- [ ] Advanced interactive features
- [ ] Export functionality
- [ ] Real-time collaboration

## Key Files
- `/app/frontend/src/services/api.js` - Frontend API service (needs integration)
- `/app/backend/server.py` - Main backend file
- `/app/backend/models/models.py` - Data models
- `/app/backend/routes/` - API routers
- `/app/SCHEMA.md` - Database schema documentation

## Known Limitations
- Frontend currently uses static mock data from `/app/frontend/src/lib/mockData.js`
- Agent endpoints in `/app/backend/routes/agents.py` are stubs
- No authentication layer
