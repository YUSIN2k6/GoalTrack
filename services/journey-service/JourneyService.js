/**
 * @file JourneyService.js
 * @description Journey Microservice managing macro goals and coordinating cascade creation/deletion
 * with MilestoneService and JournalService. Runs on local HTTP port 4501.
 */

const BaseService = require('../../shared/BaseService');
const ServiceClient = require('../../shared/ServiceClient');
const JourneyRepository = require('./JourneyRepository');

class JourneyService extends BaseService {
    /**
     * @param {Object} [options={}]
     */
    constructor(options = {}) {
        super('journey-service', options.port || 4501);
        this.repository = new JourneyRepository(options.dataDir);
        this.milestoneClient = new ServiceClient(`http://127.0.0.1:${options.milestoneServicePort || 4502}`);
        this.journalClient = new ServiceClient(`http://127.0.0.1:${options.journalServicePort || 4503}`);
        this._registerRoutes();
    }

    /** @private */
    _registerRoutes() {
        // List all journeys (pinned first, then newest)
        this.registerRoute('GET', '/journeys', async () => {
            const journeys = this.repository
                .findAll()
                .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.createdAt.localeCompare(a.createdAt));
            return { status: 200, body: { journeys } };
        });

        // Retrieve a single journey by ID
        this.registerRoute('GET', '/journeys/:id', async ({ params }) => {
            const journey = this.repository.findById(params.id);
            if (!journey) {
                return { status: 404, body: { error: 'Không tìm thấy hành trình mục tiêu' } };
            }
            return { status: 200, body: { journey } };
        });

        // Create a new journey (with optional initialMilestones array)
        this.registerRoute('POST', '/journeys', async ({ body }) => {
            if (!body.title || !String(body.title).trim()) {
                return { status: 400, body: { error: 'Tên mục tiêu lớn không được để trống' } };
            }

            const journey = this.repository.create(body);

            // If user entered initial small milestones right inside the creation wizard, create them
            if (Array.isArray(body.initialMilestones) && body.initialMilestones.length > 0) {
                await this.milestoneClient.post('/milestones/bulk', {
                    journeyId: journey.id,
                    items: body.initialMilestones
                });
            }

            return { status: 201, body: { journey } };
        });

        // Update journey details or toggle pin
        this.registerRoute('PUT', '/journeys/:id', async ({ params, body }) => {
            const updated = this.repository.update(params.id, body);
            if (!updated) {
                return { status: 404, body: { error: 'Không tìm thấy hành trình mục tiêu' } };
            }
            return { status: 200, body: { journey: updated } };
        });

        // Delete journey and cascade-remove its milestones & journal notes
        this.registerRoute('DELETE', '/journeys/:id', async ({ params }) => {
            const deleted = this.repository.delete(params.id);
            if (!deleted) {
                return { status: 404, body: { error: 'Không tìm thấy hành trình mục tiêu' } };
            }

            await Promise.allSettled([
                this.milestoneClient.delete(`/milestones/by-journey/${params.id}`),
                this.journalClient.delete(`/journals/by-journey/${params.id}`)
            ]);

            return { status: 200, body: { deleted: true } };
        });
    }
}

module.exports = JourneyService;
