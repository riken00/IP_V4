const API_URL = process.env.REACT_APP_BACKEND_URL;

class ApiService {
  async request(endpoint, options = {}) {
    const url = `${API_URL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };
    try {
      const response = await fetch(url, config);
      if (!response.ok) {
        throw new Error(`API Error: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('API Request failed:', error);
      throw error;
    }
  }

  // Projects
  async getProjects() {
    return this.request('/api/projects');
  }

  async getProject(projectId) {
    return this.request(`/api/projects/${projectId}`);
  }

  async createProject(projectData) {
    return this.request('/api/projects', {
      method: 'POST',
      body: JSON.stringify(projectData),
    });
  }

  async updateProject(projectId, updates) {
    return this.request(`/api/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deleteProject(projectId) {
    return this.request(`/api/projects/${projectId}`, {
      method: 'DELETE',
    });
  }

  // Patents
  async getPatents(projectId, filters = {}) {
    const params = new URLSearchParams(filters);
    if (projectId) params.append('project_id', projectId);
    return this.request(`/api/patents?${params}`);
  }

  // Publications
  async getPublications(projectId, filters = {}) {
    const params = new URLSearchParams(filters);
    if (projectId) params.append('project_id', projectId);
    return this.request(`/api/publications?${params}`);
  }

  // FTO Issues
  async getFTOIssues(projectId) {
    return this.request(`/api/fto-issues/project/${projectId}`);
  }

  async createFTOIssue(issueData) {
    return this.request('/api/fto-issues', {
      method: 'POST',
      body: JSON.stringify(issueData),
    });
  }

  // Tasks
  async getTasks(projectId) {
    return this.request(`/api/tasks/project/${projectId}`);
  }

  async createTask(taskData) {
    return this.request('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(taskData),
    });
  }

  // Signals
  async getSignals(limit = 50) {
    return this.request(`/api/signals?limit=${limit}`);
  }

  // Agent Actions
  async runAgentAction(agentType, action, projectId, parameters = {}) {
    return this.request(`/api/agents/${agentType}/${action}`, {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId, parameters }),
    });
  }

  // Generic agent call
  async callAgent(endpoint, payload) {
    return this.request(`/api/agents/${endpoint}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Agent chat
  async agentChat(projectId, message, context = null) {
    return this.request('/api/agents/chat', {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId, message, context }),
    });
  }

  // Health check
  async healthCheck() {
    return this.request('/api/health');
  }

  // Evidence Packs
  async getEvidencePacks(projectId) {
    return this.request(`/api/evidence-packs?project_id=${projectId}`);
  }

  async deleteEvidencePack(packId) {
    return this.request(`/api/evidence-packs/${packId}`, {
      method: 'DELETE',
    });
  }

  async createEvidencePack(packData) {
    return this.request('/api/evidence-packs', {
      method: 'POST',
      body: JSON.stringify(packData),
    });
  }

  async generateEvidenceBrief(projectId) {
    return this.request('/api/agents/research/generate-evidence-brief', {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId, parameters: {} }),
    });
  }

  async getBriefs(projectId) {
    return this.request(`/api/agents/evidence/briefs/${projectId}`);
  }

  async getBriefDetails(briefId) {
    return this.request(`/api/agents/evidence/brief/${briefId}`);
  }

  // Gate Decisions
  async getGateDecisions(projectId) {
    return this.request(`/api/gate-decisions?project_id=${projectId}`);
  }

  // Entities (replaces mockEntities)
  async getEntities(projectId, type = null) {
    let url = `/api/entities?project_id=${projectId}`;
    if (type) url += `&type=${type}`;
    return this.request(url);
  }

  // Standards (replaces mockStandards)
  async getStandards(projectId) {
    return this.request(`/api/standards?project_id=${projectId}`);
  }

  // Landscape Scans (agent results saved to DB)
  async getLandscapeScans(projectId, action = null) {
    let url = `/api/landscape-scans?project_id=${projectId}&limit=10`;
    if (action) url += `&action=${action}`;
    return this.request(url);
  }

  async saveLandscapeScan(scanData) {
    return this.request('/api/landscape-scans', {
      method: 'POST',
      body: JSON.stringify(scanData),
    });
  }

  async deleteLandscapeScan(scanId) {
    return this.request(`/api/landscape-scans/${scanId}`, {
      method: 'DELETE',
    });
  }

  async getSignals(limit = 50, projectId = null) {
    const params = new URLSearchParams({ limit });
    if (projectId) params.append('project_id', projectId);
    return this.request(`/api/signals?${params}`);
  }

  async updateSignalStatus(signalId, status) {
    return this.request(`/api/signals/${signalId}/status?status=${status}`, {
      method: 'PATCH',
    });
  }

  // Watch Rules
  async getWatchRules(projectId) {
    return this.request(`/api/signals/watch-rules?project_id=${projectId}`);
  }

  async createWatchRule(ruleData) {
    return this.request('/api/signals/watch-rules', {
      method: 'POST',
      body: JSON.stringify(ruleData),
    });
  }

  async deleteWatchRule(ruleId) {
    return this.request(`/api/signals/watch-rules/${ruleId}`, {
      method: 'DELETE',
    });
  }

  // noveltySearch
  async noveltySearch(projectId, claimText) {
    return this.request('/api/agents/research/novelty-search', {
      method: 'POST',
      body: JSON.stringify({
        project_id: projectId,
        parameters: { claim_text: claimText, description: claimText }
      }),
    });
  }

  async rankPatents(projectId, query, numResults = 8) {
    return this.request('/api/agents/research/rank-patents', {
      method: 'POST',
      body: JSON.stringify({
        project_id: projectId,
        parameters: { domain: query, num_results: numResults, criteria: 'novelty' }
      }),
    });
  }

  async draftPriorArtPack(projectId, invention) {
    return this.request('/api/agents/research/prior-art-pack', {
      method: 'POST',
      body: JSON.stringify({
        project_id: projectId,
        parameters: { invention }
      }),
    });
  }

  async getNoveltyHistory(projectId) {
    return this.request(`/api/novelty-history?project_id=${projectId}`);
  }

  async saveNoveltySearch(projectId, name, claimText, results) {
    return this.request('/api/novelty-history', {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId, name, claim_text: claimText, results }),
    });
  }

  async getGateDecisions(projectId) {
    return this.request(`/api/gate-decisions?project_id=${projectId}`);
  }

  async createGateDecision(data) {
    return this.request('/api/gate-decisions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteGateDecision(decisionId) {
    return this.request(`/api/gate-decisions/${decisionId}`, {
      method: 'DELETE',
    });
  }
}

export const apiService = new ApiService();
export default apiService;