/**
 * @file JournalService.js
 * @description Journal Microservice managing progress reflections and study notes
 * attached to Goal Journeys. Runs on local HTTP port 4503.
 */

const BaseService = require('../../shared/BaseService');
const JournalRepository = require('./JournalRepository');

class JournalService extends BaseService {
    /**
     * @param {Object} [options={}]
     */
    constructor(options = {}) {
        super('journal-service', options.port || 4503);
        this.repository = new JournalRepository(options.dataDir);
        this._registerRoutes();
    }

    /** @private */
    _registerRoutes() {
        // List journal entries (newest first, optionally filtered by journeyId)
        this.registerRoute('GET', '/journals', async ({ query }) => {
            let entries = this.repository.findAll();
            if (query.journeyId && query.journeyId !== 'all') {
                entries = entries.filter((e) => e.journeyId === query.journeyId);
            }
            entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            return { status: 200, body: { entries } };
        });

        // Add a journal note
        this.registerRoute('POST', '/journals', async ({ body }) => {
            if (!body.content || !String(body.content).trim()) {
                return { status: 400, body: { error: 'Vui lòng nhập nội dung ghi chép' } };
            }
            const entry = this.repository.create(body);
            return { status: 201, body: { entry } };
        });

        // Delete a journal note
        this.registerRoute('DELETE', '/journals/:id', async ({ params }) => {
            const deleted = this.repository.delete(params.id);
            if (!deleted) {
                return { status: 404, body: { error: 'Không tìm thấy ghi chép' } };
            }
            return { status: 200, body: { deleted: true } };
        });

        // Cascade delete journals for a deleted journey
        this.registerRoute('DELETE', '/journals/by-journey/:journeyId', async ({ params }) => {
            const removed = this.repository.deleteWhere((e) => e.journeyId === params.journeyId);
            return { status: 200, body: { removed } };
        });
    }
}

module.exports = JournalService;
