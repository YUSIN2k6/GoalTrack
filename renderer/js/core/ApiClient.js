/**
 * @file ApiClient.js
 * @description OOP HTTP client communicating with Goaltrack's Microservice API Gateway (port 4500).
 */

class ApiClient {
    constructor(baseUrl) {
        this.baseUrl =
            baseUrl ||
            (window.desktopApi && window.desktopApi.apiBaseUrl) ||
            'http://127.0.0.1:4500/api';
    }

    async request(method, endpoint, body = null) {
        const options = {
            method,
            headers: { 'Content-Type': 'application/json' }
        };
        if (body !== null) options.body = JSON.stringify(body);

        const res = await fetch(`${this.baseUrl}${endpoint}`, options);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Lỗi máy chủ (${res.status})`);
        return data;
    }

    // Health & Analytics
    getHealth() { return this.request('GET', '/health'); }
    getOverview() { return this.request('GET', '/analytics/overview'); }
    getJourneyDetail(id) { return this.request('GET', `/analytics/journey/${id}`); }

    // Journeys
    createJourney(payload) { return this.request('POST', '/journeys', payload); }
    updateJourney(id, payload) { return this.request('PUT', `/journeys/${id}`, payload); }
    deleteJourney(id) { return this.request('DELETE', `/journeys/${id}`); }

    // Milestones & Sub-tasks
    createMilestone(payload) { return this.request('POST', '/milestones', payload); }
    updateMilestone(id, payload) { return this.request('PUT', `/milestones/${id}`, payload); }
    toggleMilestone(id) { return this.request('POST', `/milestones/${id}/toggle`); }
    reorderMilestone(id, direction) {
        return this.request('POST', `/milestones/${id}/reorder`, { direction });
    }
    deleteMilestone(id) { return this.request('DELETE', `/milestones/${id}`); }

    addSubTask(milestoneId, text) {
        return this.request('POST', `/milestones/${milestoneId}/subtasks`, { text });
    }
    toggleSubTask(milestoneId, subId) {
        return this.request('POST', `/milestones/${milestoneId}/subtasks/${subId}/toggle`);
    }
    deleteSubTask(milestoneId, subId) {
        return this.request('DELETE', `/milestones/${milestoneId}/subtasks/${subId}`);
    }

    // Journals
    getJournals(journeyId = 'all') {
        return this.request('GET', `/journals?journeyId=${encodeURIComponent(journeyId)}`);
    }
    createJournal(payload) { return this.request('POST', '/journals', payload); }
    deleteJournal(id) { return this.request('DELETE', `/journals/${id}`); }
}
