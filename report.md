# TrakIntel IP_V4 – Demo Readiness Audit Report

This report summarizes the technical audit of the TrakIntel IP_V4 frontend and backend, conducted mere hours before the live demo. 

**Overall Status:** ⚠️ **RISKY**
The application is visually impressive and most core the AI-agent "Scan" features are functional. However, there are significant "Showstopper" risks related to hardcoded data, non-functional buttons, and a complete lack of authentication that must be addressed or "handled" during the demo.

---

## 🚨 CRITICAL FIXES (Perform Immediately)

### 1. Hardcoded Dashboard Metrics
*   **File:** `frontend/src/pages/Dashboard.jsx` (Lines 80-110)
*   **Problem:** FTO Issues, Tasks, and Signals counts are hardcoded (12, 18, 5). The "Agent Activity" chart is also use static data.
*   **Risk:** If you run an agent scan, the dashboard numbers won't move. It looks like a fake prototype.
*   **Fix:** Connect these to the `apiService.getSignals`, `apiService.getFTOIssues`, and `apiService.getTasks` counts.

### 2. Missing Authentication Guards
*   **File:** `frontend/src/App.js`
*   **Problem:** All routes are public. Anyone with the URL can access protected project data.
*   **Risk:** Security violation. If a user asks about login, there is no flow to show.
*   **Fix:** Wrap routes in a basic `ProtectedRoute` component that checks for a token/cookie.

### 3. Hardcoded Project Progress
*   **File:** `frontend/src/pages/ProjectOverview.jsx` (Lines 180-210)
*   **Problem:** The "Coverage Progress" chart is hardcoded to 85%.
*   **Risk:** Looks static. Even after adding 50 patents, it will stay 85%.
*   **Fix:** Calculate this based on the number of evidence packs vs. the objectives/taxonomy.

### 4. Broken "Create Watch Rule" in Radar Panel
*   **File:** `frontend/src/components/AgentWidgets/SignalRadarPanel.jsx`
*   **Problem:** The creation dialog is a dummy. It doesn't call the backend.
*   **Risk:** Creating a rule in front of the user will result in a toast, but the rule will not appear in the "Monitoring" tab.
*   **Fix:** Use `apiService.createWatchRule` inside `handleCreate`.

---

## 📋 FEATURE STATUS MAP

| Feature / Page | Status | Issues Found |
| :--- | :--- | :--- |
| **Dashboard** | ⚠️ RISKY | Hardcoded stats, Activity chart uses fake data. |
| **Projects List** | ✅ READY | Responsive and connected to API. |
| **Create Project** | ✅ READY | Input validation works, creates real project. |
| **Project Overview** | ⚠️ RISKY | Progress chart is fake. "TBD" placeholders. |
| **Landscape Explorer** | ✅ READY | Real patent/publication fetching. Charts are dynamic. |
| **Evidence Builder** | ⚠️ RISKY | "Request Approval" button is dead. Simulated export. |
| **Novelty Screening**| ✅ READY | AI analysis and Prior Art search fully connected. |
| **FTO Triage** | ⚠️ RISKY | "Escalate to Counsel" and "Draft Pack" are toast-only. |
| **Standards Brief** | ⚠️ RISKY | "Export Brief" button is dead. |
| **Entities View** | ✅ READY | Real data, well styled. |
| **Monitoring/Alerts**| ✅ READY | Real signal feed. Dismiss actions work. |
| **Gate Decisions** | ✅ READY | Real timeline, deletion works. |
| **Agent Panels** | ✅ READY | Research, Strategy, and Scouting agents work. |

---

## ⚠️ WATCH OUT FOR DURING DEMO

1.  **"Sarah Chen" Placeholders**: The sidebar and some headers use hardcoded names. Do not point them out unless your name happens to be Sarah.
2.  **Export Buttons**: Almost all "Export" buttons (CSV/PDF) only trigger a toast. Avoid clicking them if the user asks for a file.
3.  **Rate Limits**: If you run more than 10-15 agent scans in an hour, you may hit OpenAI rate limits. Pace the demo.
4.  **Back Button**: In multi-step forms (Create Project), the back button might clear state if not careful.

---

## ✅ CONFIRMED WORKING

*   **Real-time AI Scans**: Generating taxonomy, running landscape scans, and novelty assessments are 100% connected to GPT-4o.
*   **Data Persistence**: Anything the agents find is saved to MongoDB and persists across refreshes.
*   **Mobile Responsiveness**: The UI handles window resizing gracefully.
*   **Navigation**: All sidebar links work and match their intended pages.

---

## 🔧 QUICK FIX CODE SNIPPET (For Radar Rule Creation)
Replace `handleCreate` in `SignalRadarPanel.jsx`:
```javascript
const handleCreate = async () => {
    try {
        await apiService.createWatchRule({
            project_id: projectId || 'proj_001',
            entities: form.entities.split(',').map(e => e.trim()),
            keywords: form.keywords.split(',').map(k => k.trim()),
            frequency: form.frequency
        });
        toast.success('Watch rule saved!');
        setOpen(false);
    } catch {
        toast.error('Failed to save rule');
    }
};
```
