// Mock Data Store for TrakIntel

export const mockProjects = [
  {
    id: "proj_001",
    name: "AI Guardrail Systems",
    domain: "AI Safety & Compliance",
    objectives: "Identify existing IP landscape for AI safety guardrails and develop patent strategy",
    scope_keywords: ["AI safety", "guardrails", "compliance", "content moderation", "AI ethics"],
    exclusions: ["general machine learning", "traditional content filtering"],
    geographies: ["US", "EU", "CN"],
    time_range: "2019-2025",
    owners: { lead: "Sarah Chen", analyst: "Mark Rodriguez" },
    status: "active",
    priority: "high",
    last_agent_update: "2025-02-09T14:30:00Z",
    coverage: 85,
    risk_level: 2,
    open_actions: 5
  },
  {
    id: "proj_002",
    name: "Quantum Cryptography",
    domain: "Quantum Computing",
    objectives: "Map quantum encryption patent landscape and identify FTO risks",
    scope_keywords: ["quantum cryptography", "QKD", "post-quantum", "quantum encryption"],
    exclusions: ["classical cryptography"],
    geographies: ["US", "EU", "JP", "KR"],
    time_range: "2018-2025",
    owners: { lead: "Dr. James Liu", analyst: "Emma Watson" },
    status: "active",
    priority: "critical",
    last_agent_update: "2025-02-10T09:15:00Z",
    coverage: 92,
    risk_level: 3,
    open_actions: 8
  }
];

export const mockPatents = [
  {
    patent_id: "US11234567B2",
    title: "System and method for real-time AI content safety validation",
    assignee: "SafeAI Inc.",
    inventors: ["John Smith", "Alice Brown"],
    priority_date: "2021-03-15",
    publication_date: "2023-01-24",
    jurisdictions: ["US"],
    ipc: ["G06N 3/08", "G06F 21/62"],
    abstract: "A system for monitoring and validating AI-generated content in real-time using multi-layered guardrails...",
    claims_summary: "20 claims covering real-time monitoring, multi-layer validation, and automated content flagging",
    citations_forward: 12,
    citations_backward: 45,
    family_id: "FAM-001",
    legal_status: "Active",
    link: "https://patents.google.com/patent/US11234567B2",
    relevance_score: 0.94,
    novelty_flag: true,
    evidence_links: ["evidence_001", "evidence_003"],
    confidence: 0.92
  },
  {
    patent_id: "EP3876123A1",
    title: "Adaptive guardrail framework for language model outputs",
    assignee: "TechGuard GmbH",
    inventors: ["Maria Schmidt", "Hans Mueller"],
    priority_date: "2020-09-10",
    publication_date: "2022-09-07",
    jurisdictions: ["EP"],
    ipc: ["G06N 3/04", "G06F 40/30"],
    abstract: "An adaptive framework that dynamically adjusts content filtering rules based on context...",
    claims_summary: "15 claims on adaptive rule engines, context-aware filtering",
    citations_forward: 8,
    citations_backward: 32,
    family_id: "FAM-002",
    legal_status: "Pending",
    link: "https://patents.google.com/patent/EP3876123A1",
    relevance_score: 0.88,
    novelty_flag: false,
    evidence_links: ["evidence_002"],
    confidence: 0.85
  },
  {
    patent_id: "CN114234567A",
    title: "AI model safety verification using blockchain-based audit trails",
    assignee: "Beijing AI Labs",
    inventors: ["Wei Zhang", "Li Wang"],
    priority_date: "2021-06-20",
    publication_date: "2023-03-28",
    jurisdictions: ["CN"],
    ipc: ["G06N 20/00", "H04L 9/06"],
    abstract: "A method for creating immutable audit trails of AI model decisions using blockchain technology...",
    claims_summary: "18 claims covering blockchain integration, audit trail generation",
    citations_forward: 5,
    citations_backward: 28,
    family_id: "FAM-003",
    legal_status: "Active",
    link: "https://patents.google.com/patent/CN114234567A",
    relevance_score: 0.79,
    novelty_flag: false,
    evidence_links: [],
    confidence: 0.78
  }
];

export const mockPublications = [
  {
    pub_id: "arxiv_2301_12345",
    title: "Towards Robust AI Guardrails: A Comprehensive Survey",
    authors: ["Sarah Johnson", "Michael Chen", "Aisha Patel"],
    affiliations: ["MIT CSAIL", "Stanford AI Lab"],
    venue: "arXiv preprint",
    year: 2023,
    abstract: "This survey examines current approaches to AI safety guardrails, categorizing techniques into rule-based, ML-based, and hybrid systems...",
    keywords: ["AI safety", "guardrails", "content moderation", "robustness"],
    citations: 156,
    link: "https://arxiv.org/abs/2301.12345",
    relevance_score: 0.96,
    evidence_links: ["evidence_001", "evidence_004"],
    confidence: 0.94
  },
  {
    pub_id: "acl_2023_001",
    title: "Real-time Content Safety Filters for Large Language Models",
    authors: ["David Kim", "Lisa Rodriguez"],
    affiliations: ["Google Research"],
    venue: "ACL 2023",
    year: 2023,
    abstract: "We present a novel approach to real-time safety filtering that reduces latency while maintaining high accuracy...",
    keywords: ["LLM", "safety", "real-time filtering"],
    citations: 89,
    link: "https://aclanthology.org/2023.acl-long.001",
    relevance_score: 0.91,
    evidence_links: ["evidence_002"],
    confidence: 0.89
  }
];

export const mockStandards = [
  {
    std_id: "ISO_IEC_42001_2023",
    body: "ISO/IEC",
    title: "Information technology — Artificial intelligence — Management system",
    version: "1.0",
    date: "2023-12-15",
    scope: "Specifies requirements for establishing, implementing, maintaining and continually improving an AI management system",
    link: "https://www.iso.org/standard/81230.html",
    relevance_score: 0.87,
    confidence: 0.92
  },
  {
    std_id: "IEEE_7000_2021",
    body: "IEEE",
    title: "Model Process for Addressing Ethical Concerns During System Design",
    version: "2021",
    date: "2021-09-24",
    scope: "Establishes a set of processes by which engineers and technologists can include consideration of ethical values",
    link: "https://standards.ieee.org/standard/7000-2021.html",
    relevance_score: 0.82,
    confidence: 0.88
  }
];

export const mockEntities = [
  {
    entity_id: "ent_001",
    name: "SafeAI Inc.",
    type: "company",
    hq: "San Francisco, CA",
    website: "https://safeai.com",
    portfolio_size: 127,
    top_domains: ["AI Safety", "Content Moderation", "NLP"],
    key_people: ["CEO: John Smith", "CTO: Alice Brown"]
  },
  {
    entity_id: "ent_002",
    name: "MIT CSAIL",
    type: "university",
    hq: "Cambridge, MA",
    website: "https://www.csail.mit.edu",
    portfolio_size: 45,
    top_domains: ["AI", "Machine Learning", "Robotics"],
    key_people: ["Director: Prof. Daniela Rus"]
  }
];

export const mockSignals = [
  {
    signal_id: "sig_001",
    type: "new_patent",
    title: "New Patent Filed: OpenAI Safety Framework",
    entity: "OpenAI",
    date: "2025-02-08",
    impact: "high",
    summary: "OpenAI filed a comprehensive patent covering multi-stage safety verification for LLMs",
    link: "https://patents.google.com/...",
    recommended_action: "Review for potential FTO issues",
    status: "new"
  },
  {
    signal_id: "sig_002",
    type: "new_publication",
    title: "Nature Paper: Adversarial Testing of AI Guardrails",
    entity: "DeepMind",
    date: "2025-02-09",
    impact: "medium",
    summary: "DeepMind published breakthrough research on adversarial attacks against safety systems",
    link: "https://nature.com/...",
    recommended_action: "Update evidence pack with new findings",
    status: "new"
  }
];

export const mockFTOIssues = [
  {
    issue_id: "fto_001",
    project_id: "proj_001",
    jurisdiction: "US",
    risk_level: 3,
    patent_refs: ["US11234567B2", "US10987654B1"],
    rationale: "Our proposed real-time validation approach may overlap with claims 1-5 of US11234567B2",
    mitigation_options: ["Design around using batch processing", "License from SafeAI Inc.", "Partner for co-development"],
    owner: "Sarah Chen",
    status: "under_review"
  },
  {
    issue_id: "fto_002",
    project_id: "proj_001",
    jurisdiction: "EU",
    risk_level: 2,
    patent_refs: ["EP3876123A1"],
    rationale: "Potential overlap in adaptive filtering mechanisms",
    mitigation_options: ["Wait for examination outcome", "Design alternative approach"],
    owner: "Mark Rodriguez",
    status: "monitoring"
  }
];

export const mockEvidencePacks = [
  {
    pack_id: "pack_001",
    project_id: "proj_001",
    type: "Landscape",
    version: "v2.1",
    sections: ["Executive Summary", "Technology Overview", "Patent Analysis", "Key Players", "Whitespace Analysis"],
    link: "/evidence/pack_001_v2.1.pdf",
    created_by: "Mark Rodriguez",
    approvals: ["Sarah Chen"],
    last_updated: "2025-02-08T16:45:00Z"
  },
  {
    pack_id: "pack_002",
    project_id: "proj_001",
    type: "FTO_Triage",
    version: "v1.0",
    sections: ["Risk Assessment", "Jurisdiction Analysis", "Mitigation Strategies"],
    link: "/evidence/pack_002_v1.0.pdf",
    created_by: "Sarah Chen",
    approvals: [],
    last_updated: "2025-02-09T11:20:00Z"
  }
];

export const mockWatchRules = [
  {
    rule_id: "watch_001",
    project_id: "proj_001",
    entities: ["OpenAI", "Anthropic", "Google DeepMind"],
    keywords: ["AI safety", "guardrails", "content moderation"],
    cpc: ["G06N 3/08"],
    authors: [],
    triggers: ["new_patent", "new_pub", "legal_status_change"],
    frequency: "daily",
    notify_roles: ["lead", "analyst"]
  }
];

export const mockTasks = [
  {
    task_id: "task_001",
    project_id: "proj_001",
    title: "Review FTO issue with SafeAI patent",
    assignee: "Sarah Chen",
    due_date: "2025-02-15",
    status: "in_progress",
    dependency: null
  },
  {
    task_id: "task_002",
    project_id: "proj_001",
    title: "Update landscape evidence pack with Q1 2025 patents",
    assignee: "Mark Rodriguez",
    due_date: "2025-02-20",
    status: "pending",
    dependency: null
  }
];

export const mockDecisions = [
  {
    decision_id: "dec_001",
    project_id: "proj_001",
    gate: "LandscapeComplete",
    decision: "approved",
    rationale: "Landscape analysis complete with 85% coverage. Identified 3 key competitors and 2 whitespace areas.",
    date: "2025-01-30",
    approvers: ["Sarah Chen", "VP R&D"]
  },
  {
    decision_id: "dec_002",
    project_id: "proj_001",
    gate: "NoveltyReview",
    decision: "approved_with_conditions",
    rationale: "Novel approach validated but requires FTO clearance for US market",
    date: "2025-02-05",
    approvers: ["Sarah Chen", "Legal Counsel"]
  }
];

export const mockQueryRuns = [
  {
    run_id: "run_001",
    project_id: "proj_001",
    query_text: "(AI OR artificial intelligence) AND (safety OR guardrail OR content moderation)",
    filters: {
      year_range: "2019-2025",
      jurisdictions: ["US", "EP", "CN"],
      cpc: ["G06N"]
    },
    sources_selected: ["patents", "publications"],
    coverage_metrics: {
      total_patents: 1247,
      total_publications: 856,
      top_assignees: [{name: "Google", count: 145}, {name: "Microsoft", count: 98}, {name: "IBM", count: 76}],
      year_histogram: [{year: 2019, count: 120}, {year: 2020, count: 185}, {year: 2021, count: 245}, {year: 2022, count: 298}, {year: 2023, count: 312}, {year: 2024, count: 287}]
    },
    created_at: "2025-01-15T10:00:00Z",
    created_by: "Mark Rodriguez",
    status: "completed"
  }
];

// Helper functions
export const getProjectById = (id) => mockProjects.find(p => p.id === id);
export const getPatentsByProject = (projectId) => mockPatents;
export const getPublicationsByProject = (projectId) => mockPublications;
export const getStandardsByProject = (projectId) => mockStandards;
export const getEntitiesByProject = (projectId) => mockEntities;
export const getSignalsByProject = (projectId) => mockSignals;
export const getFTOIssuesByProject = (projectId) => mockFTOIssues.filter(i => i.project_id === projectId);
export const getEvidencePacksByProject = (projectId) => mockEvidencePacks.filter(p => p.project_id === projectId);
export const getTasksByProject = (projectId) => mockTasks.filter(t => t.project_id === projectId);
export const getDecisionsByProject = (projectId) => mockDecisions.filter(d => d.project_id === projectId);