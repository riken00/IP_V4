# TrakIntel Database Schema

**Database**: MongoDB  
**Version**: 1.0  
**Last Updated**: 2025-02-11

---

## Overview

TrakIntel uses MongoDB as its primary database for storing IP research data, agent outputs, and project management information. This schema is designed for flexibility and scalability to handle large volumes of patent, publication, and standards data.

---

## Collections

### 1. `research_projects`

Stores IP research project information and metadata.

```javascript
{
  _id: ObjectId,
  project_id: String,              // Unique project identifier (e.g., "proj_001")
  name: String,                    // Project name
  domain: String,                  // Technology domain
  objectives: String,              // Research objectives
  scope_keywords: [String],        // Keywords defining scope
  exclusions: [String],            // Terms to exclude
  geographies: [String],           // Target jurisdictions (e.g., ["US", "EU", "CN"])
  time_range: String,              // Time period (e.g., "2019-2025")
  owners: {
    lead: String,                  // Project lead name
    analyst: String                // Assigned analyst name
  },
  status: String,                  // "active" | "completed" | "archived" | "on_hold"
  priority: String,                // "low" | "medium" | "high" | "critical"
  coverage: Number,                // Coverage percentage (0-100)
  risk_level: Number,              // Risk level (1-5)
  open_actions: Number,            // Count of open action items
  last_agent_update: Date,         // Timestamp of last agent activity
  created_at: Date,
  updated_at: Date,
  created_by: String,
  updated_by: String
}
```

**Indexes:**
- `project_id` (unique)
- `status`
- `priority`
- `created_at`

---

### 2. `query_runs`

Stores landscape scan/search query executions and results metadata.

```javascript
{
  _id: ObjectId,
  run_id: String,                  // Unique run identifier
  project_id: String,              // Reference to research_projects
  query_text: String,              // Boolean search query
  filters: {
    year_range: String,            // e.g., "2019-2025"
    jurisdictions: [String],       // e.g., ["US", "EP", "CN"]
    cpc: [String],                 // CPC/IPC classification codes
    assignees: [String],           // Filter by assignees
    venues: [String]               // For publications
  },
  sources_selected: [String],      // ["patents", "publications", "standards", "grants"]
  coverage_metrics: {
    total_patents: Number,
    total_publications: Number,
    total_standards: Number,
    top_assignees: [{
      name: String,
      count: Number
    }],
    top_authors: [{
      name: String,
      count: Number
    }],
    year_histogram: [{
      year: Number,
      count: Number
    }],
    cpc_distribution: [{
      code: String,
      count: Number
    }]
  },
  status: String,                  // "running" | "completed" | "failed"
  created_at: Date,
  created_by: String,
  execution_time_ms: Number        // Query execution time
}
```

**Indexes:**
- `run_id` (unique)
- `project_id`
- `created_at`

---

### 3. `patents`

Stores patent records from various patent offices.

```javascript
{
  _id: ObjectId,
  patent_id: String,               // Patent number (e.g., "US11234567B2")
  title: String,
  assignee: String,                // Current assignee/owner
  inventors: [String],             // Inventor names
  priority_date: Date,             // Priority/filing date
  publication_date: Date,
  grant_date: Date,                // If granted
  jurisdictions: [String],         // ["US", "EP", "CN"]
  ipc: [String],                   // IPC classification codes
  cpc: [String],                   // CPC classification codes
  abstract: String,
  claims_summary: String,          // Summary of claims
  claims_full: String,             // Full claims text (optional)
  description: String,             // Full description (optional)
  citations_forward: Number,       // Count of forward citations
  citations_backward: Number,      // Count of backward citations
  citation_patent_ids: [String],   // Referenced patent IDs
  family_id: String,               // Patent family identifier
  family_size: Number,             // Number of family members
  legal_status: String,            // "Active" | "Pending" | "Expired" | "Abandoned"
  link: String,                    // URL to patent document
  
  // Agent-generated fields
  relevance_score: Number,         // 0.0 - 1.0
  novelty_flag: Boolean,           // Flagged as novel/innovative
  evidence_links: [String],        // Links to evidence items
  confidence: Number,              // Agent confidence (0.0 - 1.0)
  agent_notes: String,             // Agent analysis notes
  
  // Metadata
  project_ids: [String],           // Associated projects
  added_by_run_id: String,         // Query run that found this
  indexed_at: Date,
  last_updated: Date
}
```

**Indexes:**
- `patent_id` (unique)
- `project_ids`
- `assignee`
- `publication_date`
- `relevance_score`
- `cpc`
- Text index on `title`, `abstract`

---

### 4. `publications`

Stores academic publications, research papers, and preprints.

```javascript
{
  _id: ObjectId,
  pub_id: String,                  // Unique publication ID
  doi: String,                     // Digital Object Identifier
  title: String,
  authors: [String],               // Author names
  affiliations: [String],          // Author affiliations
  venue: String,                   // Journal/Conference name
  venue_type: String,              // "journal" | "conference" | "preprint"
  year: Number,
  publication_date: Date,
  abstract: String,
  keywords: [String],
  citations: Number,               // Citation count
  link: String,                    // URL to publication
  pdf_url: String,                 // Direct PDF link
  
  // Agent-generated fields
  relevance_score: Number,         // 0.0 - 1.0
  evidence_links: [String],
  confidence: Number,
  agent_notes: String,
  
  // Metadata
  project_ids: [String],
  added_by_run_id: String,
  indexed_at: Date,
  last_updated: Date
}
```

**Indexes:**
- `pub_id` (unique)
- `doi` (unique, sparse)
- `project_ids`
- `year`
- `relevance_score`
- Text index on `title`, `abstract`, `keywords`

---

### 5. `standards`

Stores technical standards from standards organizations.

```javascript
{
  _id: ObjectId,
  std_id: String,                  // Standard identifier (e.g., "ISO_IEC_42001_2023")
  body: String,                    // Standards body (ISO, IEC, IEEE, 3GPP, etc.)
  title: String,
  version: String,                 // Version number
  publication_date: Date,
  status: String,                  // "Published" | "Draft" | "Under Review" | "Withdrawn"
  scope: String,                   // Description of scope
  technical_committee: String,     // TC/SC responsible
  related_standards: [String],     // Related standard IDs
  link: String,                    // URL to standard
  
  // Agent-generated fields
  relevance_score: Number,
  confidence: Number,
  agent_notes: String,
  
  // Metadata
  project_ids: [String],
  indexed_at: Date,
  last_updated: Date
}
```

**Indexes:**
- `std_id` (unique)
- `project_ids`
- `body`
- `publication_date`

---

### 6. `entities`

Stores information about assignees, authors, organizations, and labs.

```javascript
{
  _id: ObjectId,
  entity_id: String,               // Unique entity identifier
  name: String,                    // Organization/person name
  aliases: [String],               // Alternative names
  type: String,                    // "company" | "university" | "research_lab" | "individual" | "government"
  country: String,                 // Country code
  hq: String,                      // Headquarters location
  website: String,
  founded_year: Number,
  
  // IP Portfolio metrics
  portfolio_size: Number,          // Total patents/publications
  patent_count: Number,
  publication_count: Number,
  top_domains: [String],           // Key technology areas
  top_cpc_codes: [String],
  
  // Key people
  key_people: [{
    name: String,
    role: String
  }],
  
  // Agent-generated insights
  competitive_position: String,    // "leader" | "challenger" | "follower" | "niche"
  collaboration_network: [String], // Entity IDs of collaborators
  
  // Metadata
  project_ids: [String],
  last_analyzed: Date,
  created_at: Date,
  updated_at: Date
}
```

**Indexes:**
- `entity_id` (unique)
- `name`
- `type`
- `project_ids`

---

### 7. `claim_maps`

Maps claims or hypotheses to supporting/conflicting evidence.

```javascript
{
  _id: ObjectId,
  claim_map_id: String,
  project_id: String,
  claim_text: String,              // Claim or technical hypothesis
  claim_type: String,              // "product_claim" | "method_claim" | "hypothesis"
  
  supporting_evidence: [{
    type: String,                  // "patent" | "publication" | "standard"
    reference_id: String,          // ID of evidence item
    relevance: Number,             // 0.0 - 1.0
    notes: String,
    added_at: Date
  }],
  
  conflicting_evidence: [{
    type: String,
    reference_id: String,
    conflict_type: String,         // "prior_art" | "blocking" | "contradiction"
    notes: String,
    added_at: Date
  }],
  
  gaps: [String],                  // Identified gaps in evidence
  confidence: Number,              // Overall confidence in claim
  agent_assessment: String,        // Agent's analysis
  
  created_at: Date,
  created_by: String,
  updated_at: Date,
  updated_by: String
}
```

**Indexes:**
- `claim_map_id` (unique)
- `project_id`

---

### 8. `fto_issues`

Freedom-to-Operate triage items (non-legal analysis).

```javascript
{
  _id: ObjectId,
  issue_id: String,
  project_id: String,
  title: String,                   // Brief description
  jurisdiction: String,            // Target jurisdiction
  risk_level: Number,              // 1-5 (1=low, 5=critical)
  
  patent_refs: [{
    patent_id: String,
    claims_at_issue: [Number],     // Specific claim numbers
    overlap_description: String
  }],
  
  rationale: String,               // Why this is a risk
  technical_analysis: String,      // Technical overlap details
  
  mitigation_options: [{
    strategy: String,              // "design_around" | "license" | "partner" | "challenge" | "monitor"
    description: String,
    estimated_effort: String,      // "low" | "medium" | "high"
    estimated_cost: String,        // "low" | "medium" | "high"
    recommended: Boolean
  }],
  
  status: String,                  // "identified" | "under_review" | "mitigating" | "resolved" | "monitoring"
  priority: String,                // "low" | "medium" | "high" | "critical"
  owner: String,                   // Assigned person
  due_date: Date,
  
  // Legal escalation
  escalated_to_counsel: Boolean,
  counsel_notes: String,
  legal_opinion_date: Date,
  
  created_at: Date,
  created_by: String,
  updated_at: Date,
  updated_by: String
}
```

**Indexes:**
- `issue_id` (unique)
- `project_id`
- `risk_level`
- `status`
- `jurisdiction`

---

### 9. `evidence_packs`

Artifacts/reports generated for projects.

```javascript
{
  _id: ObjectId,
  pack_id: String,
  project_id: String,
  type: String,                    // "Landscape" | "EvidencePack" | "PriorArtPack" | "FTO_Triage" | "StandardsBrief"
  title: String,
  version: String,                 // e.g., "v1.0", "v2.3"
  
  sections: [{
    section_id: String,
    title: String,
    content: String,               // HTML or Markdown
    order: Number,
    references: [String]           // IDs of patents/pubs/standards
  }],
  
  metadata: {
    page_count: Number,
    word_count: Number,
    reference_count: Number
  },
  
  // File storage
  file_url: String,                // URL to generated PDF/DOCX
  file_format: String,             // "pdf" | "docx" | "html"
  
  // Collaboration
  comments: [{
    comment_id: String,
    user: String,
    text: String,
    section_id: String,            // Optional - tied to specific section
    created_at: Date
  }],
  
  // Approval workflow
  approvals: [{
    approver: String,
    status: String,                // "pending" | "approved" | "rejected"
    notes: String,
    timestamp: Date
  }],
  
  status: String,                  // "draft" | "under_review" | "approved" | "published"
  
  created_at: Date,
  created_by: String,
  last_updated: Date,
  updated_by: String
}
```

**Indexes:**
- `pack_id` (unique)
- `project_id`
- `type`
- `status`

---

### 10. `watch_rules`

Monitoring rules for automated alerts.

```javascript
{
  _id: ObjectId,
  rule_id: String,
  project_id: String,
  name: String,                    // Descriptive name
  description: String,
  
  // Monitoring criteria
  entities: [String],              // Entity names/IDs to watch
  keywords: [String],              // Keywords to monitor
  cpc_codes: [String],             // CPC/IPC codes
  authors: [String],               // Specific authors
  jurisdictions: [String],
  
  triggers: [String],              // ["new_patent", "new_pub", "new_standard", "legal_status_change", "citation"]
  
  frequency: String,               // "realtime" | "daily" | "weekly" | "monthly"
  
  // Notifications
  notify_roles: [String],          // ["lead", "analyst", "legal"]
  notify_emails: [String],         // Additional email addresses
  
  status: String,                  // "active" | "paused" | "archived"
  
  // Execution tracking
  last_executed: Date,
  next_execution: Date,
  execution_count: Number,
  alerts_generated: Number,
  
  created_at: Date,
  created_by: String,
  updated_at: Date
}
```

**Indexes:**
- `rule_id` (unique)
- `project_id`
- `status`
- `next_execution`

---

### 11. `signals`

Alerts/signals generated by monitoring agents.

```javascript
{
  _id: ObjectId,
  signal_id: String,
  project_id: String,
  rule_id: String,                 // Which watch rule triggered this
  
  type: String,                    // "new_patent" | "new_publication" | "new_standard" | "legal_status_change" | "competitor_filing" | "key_hire" | "funding_round"
  title: String,
  entity: String,                  // Organization/person involved
  
  // Details
  reference_id: String,            // ID of patent/pub/standard
  summary: String,
  full_details: Object,            // Type-specific details
  
  impact: String,                  // "low" | "medium" | "high" | "critical"
  impact_reasoning: String,        // Why this matters
  
  recommended_action: String,      // Suggested next step
  
  // Workflow
  status: String,                  // "new" | "reviewed" | "dismissed" | "actioned"
  reviewed_by: String,
  reviewed_at: Date,
  action_taken: String,
  
  detected_at: Date,
  created_at: Date
}
```

**Indexes:**
- `signal_id` (unique)
- `project_id`
- `rule_id`
- `status`
- `detected_at`
- `impact`

---

### 12. `tasks`

Action items and tasks within projects.

```javascript
{
  _id: ObjectId,
  task_id: String,
  project_id: String,
  title: String,
  description: String,
  
  type: String,                    // "research" | "review" | "escalation" | "mitigation" | "approval"
  related_to: {
    type: String,                  // "fto_issue" | "signal" | "evidence_pack" | "claim_map"
    id: String
  },
  
  assignee: String,
  due_date: Date,
  priority: String,                // "low" | "medium" | "high" | "urgent"
  status: String,                  // "pending" | "in_progress" | "blocked" | "completed" | "cancelled"
  
  dependencies: [String],          // Task IDs this depends on
  subtasks: [{
    title: String,
    completed: Boolean
  }],
  
  // Progress tracking
  progress_percentage: Number,     // 0-100
  estimated_hours: Number,
  actual_hours: Number,
  
  created_at: Date,
  created_by: String,
  completed_at: Date,
  updated_at: Date
}
```

**Indexes:**
- `task_id` (unique)
- `project_id`
- `assignee`
- `status`
- `due_date`

---

### 13. `decisions`

Gate decisions and approvals for project milestones.

```javascript
{
  _id: ObjectId,
  decision_id: String,
  project_id: String,
  
  gate: String,                    // "ScopeFreeze" | "LandscapeComplete" | "NoveltyReview" | "FTO_Triage" | "GoNoGo"
  gate_description: String,
  
  decision: String,                // "approved" | "approved_with_conditions" | "rejected" | "deferred"
  rationale: String,               // Why this decision was made
  conditions: [String],            // If approved with conditions
  
  // Supporting data
  evidence_pack_ids: [String],     // Related evidence packs
  risk_assessment: String,
  financial_impact: String,
  strategic_alignment: String,
  
  // Approval process
  approvers: [{
    name: String,
    role: String,
    vote: String,                  // "approve" | "reject" | "abstain"
    comments: String,
    timestamp: Date
  }],
  
  required_approvers: Number,
  actual_approvers: Number,
  
  decision_date: Date,
  effective_date: Date,
  
  // Follow-up
  action_items: [String],          // Task IDs created as result
  next_gate: String,
  
  created_at: Date,
  created_by: String
}
```

**Indexes:**
- `decision_id` (unique)
- `project_id`
- `gate`
- `decision_date`

---

### 14. `users`

User accounts and roles (for authentication).

```javascript
{
  _id: ObjectId,
  user_id: String,
  email: String,
  name: String,
  role: String,                    // "admin" | "ip_lead" | "analyst" | "legal_counsel" | "viewer"
  
  // Permissions
  permissions: [String],           // ["create_project", "approve_decisions", "run_agents", "view_only"]
  
  // Assigned projects
  project_assignments: [{
    project_id: String,
    role: String                   // "lead" | "analyst" | "contributor" | "viewer"
  }],
  
  // Preferences
  preferences: {
    email_notifications: Boolean,
    notification_frequency: String,
    default_view: String
  },
  
  last_login: Date,
  created_at: Date,
  updated_at: Date,
  active: Boolean
}
```

**Indexes:**
- `user_id` (unique)
- `email` (unique)
- `role`

---

### 15. `agent_runs`

Tracks agent execution history and results.

```javascript
{
  _id: ObjectId,
  run_id: String,
  project_id: String,
  
  agent_type: String,              // "ip_research" | "mr_z" | "signal_radar" | "scouting"
  action: String,                  // Specific action (e.g., "generate_taxonomy", "landscape_scan")
  
  // Input
  input_parameters: Object,        // Action-specific parameters
  
  // Output
  status: String,                  // "running" | "completed" | "failed"
  results: Object,                 // Action-specific results
  confidence: Number,
  results_count: Number,
  
  // Performance
  execution_time_ms: Number,
  tokens_used: Number,             // If using LLM
  cost: Number,                    // Estimated cost
  
  // Error handling
  error_message: String,
  error_stack: String,
  
  started_at: Date,
  completed_at: Date,
  created_by: String
}
```

**Indexes:**
- `run_id` (unique)
- `project_id`
- `agent_type`
- `status`
- `started_at`

---

## Relationships

### One-to-Many
- `research_projects` → `query_runs`
- `research_projects` → `evidence_packs`
- `research_projects` → `fto_issues`
- `research_projects` → `tasks`
- `research_projects` → `decisions`
- `research_projects` → `watch_rules`
- `research_projects` → `signals`
- `watch_rules` → `signals`

### Many-to-Many
- `research_projects` ↔ `patents` (via `project_ids` array)
- `research_projects` ↔ `publications` (via `project_ids` array)
- `research_projects` ↔ `standards` (via `project_ids` array)
- `research_projects` ↔ `entities` (via `project_ids` array)

---

## Data Integrity Rules

1. **Cascade Delete**: When a project is deleted, all related records should be archived (soft delete)
2. **Reference Validation**: `project_id`, `patent_id`, `pub_id` references should be validated
3. **Status Transitions**: Workflow statuses follow defined state machines
4. **Timestamps**: All collections include `created_at` and `updated_at` timestamps
5. **Audit Trail**: Critical operations (decisions, approvals) maintain full audit logs

---

## Performance Considerations

### Indexes
- All primary IDs have unique indexes
- Compound indexes on frequently queried combinations (e.g., `project_id + status`)
- Text indexes on searchable content fields
- Date indexes for time-range queries

### Data Archival
- Projects older than 3 years → moved to `research_projects_archive`
- Signals/Tasks older than 1 year → moved to archive collections

### Aggregation Pipelines
- Pre-computed aggregations for dashboard metrics
- Cached query results for expensive landscape scans

---

## Security

### Field-Level Encryption
- `users.password` (hashed)
- Sensitive notes fields (optional)

### Access Control
- Row-level security based on `project_assignments`
- Legal counsel fields restricted to `legal_counsel` role

---

## Backup Strategy

- **Daily**: Incremental backups of all collections
- **Weekly**: Full database backup
- **Retention**: 30 days rolling + quarterly archives
- **Disaster Recovery**: RPO = 24 hours, RTO = 4 hours

---

## Migration Notes

### Version History
- **v1.0** (2025-02-11): Initial schema design

### Future Enhancements
- Add `collaboration` collection for real-time co-editing
- Add `notifications` collection for in-app notifications
- Add `audit_log` collection for compliance tracking
- Add `api_keys` collection for agent API management

---

## API Integration Points

### Agent APIs (User's Custom Backend)
All agent actions in the frontend will call these endpoints:

**IP/Research Agent**
- `POST /api/agents/research/generate-taxonomy`
- `POST /api/agents/research/landscape-scan`
- `POST /api/agents/research/rank-patents`
- `POST /api/agents/research/claim-map`
- `POST /api/agents/research/prior-art-pack`
- `POST /api/agents/research/fto-triage-pack`

**Mr. Z Strategy Agent**
- `POST /api/agents/strategy/landscape-implications`
- `POST /api/agents/strategy/translate-evidence`
- `POST /api/agents/strategy/build-buy-partner`
- `POST /api/agents/strategy/executive-brief`

**Signal Radar**
- `GET /api/agents/radar/refresh-signals`
- `POST /api/agents/radar/create-watch-rule`

**Scouting Agent**
- `POST /api/agents/scouting/find-partners`
- `POST /api/agents/scouting/generate-shortlist`

---

## Notes

- All dates stored in UTC
- All IDs prefixed with type (e.g., `proj_`, `pat_`, `pub_`)
- Agent confidence scores normalized to 0.0-1.0
- Status enums enforced at application layer
- Legal/compliance fields clearly marked as "triage only, not legal advice"
