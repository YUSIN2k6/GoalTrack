/**
 * @file MilestoneService.js
 * @description Milestone Microservice managing roadmap checkpoints, bite-sized sub-tasks,
 * completion ticks, and milestone reordering. Runs on local HTTP port 4502.
 */

const crypto = require('crypto');
const BaseService = require('../../shared/BaseService');
const MilestoneRepository = require('./MilestoneRepository');

class MilestoneService extends BaseService {
    /**
     * @param {Object} [options={}]
     */
    constructor(options = {}) {
        super('milestone-service', options.port || 4502);
        this.repository = new MilestoneRepository(options.dataDir);
        this._registerRoutes();
    }

    /** @private */
    _registerRoutes() {
        // List milestones (optionally filtered by journeyId)
        this.registerRoute('GET', '/milestones', async ({ query }) => {
            const milestones = query.journeyId
                ? this.repository.findByJourney(query.journeyId)
                : this.repository.findAll().sort((a, b) => a.order - b.order);
            return { status: 200, body: { milestones } };
        });

        // Create a single milestone at the end of a journey's path
        this.registerRoute('POST', '/milestones', async ({ body }) => {
            if (!body.journeyId || !body.title || !String(body.title).trim()) {
                return { status: 400, body: { error: 'Vui lòng nhập tên mục tiêu nhỏ' } };
            }

            const existing = this.repository.findByJourney(body.journeyId);
            const nextOrder = existing.length > 0 ? Math.max(...existing.map((m) => m.order)) + 1 : 1;

            const milestone = this.repository.create({
                ...body,
                order: body.order || nextOrder
            });
            return { status: 201, body: { milestone } };
        });

        // Bulk-create ordered milestones for a newly created journey
        this.registerRoute('POST', '/milestones/bulk', async ({ body }) => {
            const journeyId = body.journeyId;
            const items = Array.isArray(body.items) ? body.items : [];
            const created = [];

            items.forEach((item, idx) => {
                const title = typeof item === 'string' ? item : item.title;
                if (title && String(title).trim()) {
                    const m = this.repository.create({
                        journeyId,
                        order: idx + 1,
                        title: String(title).trim(),
                        dueDate: item.dueDate || '',
                        note: item.note || '',
                        subTasks: Array.isArray(item.subTasks) ? item.subTasks : []
                    });
                    created.push(m);
                }
            });

            return { status: 201, body: { milestones: created } };
        });

        // Update milestone metadata (title, dueDate, note)
        this.registerRoute('PUT', '/milestones/:id', async ({ params, body }) => {
            const updated = this.repository.update(params.id, body);
            if (!updated) {
                return { status: 404, body: { error: 'Không tìm thấy chặng mục tiêu' } };
            }
            return { status: 200, body: { milestone: updated } };
        });

        // Tick / untick an entire milestone checkpoint
        this.registerRoute('POST', '/milestones/:id/toggle', async ({ params }) => {
            const milestone = this.repository.findById(params.id);
            if (!milestone) {
                return { status: 404, body: { error: 'Không tìm thấy chặng mục tiêu' } };
            }

            const nextCompleted = !milestone.completed;
            const nextSubTasks = milestone.subTasks.map((st) => ({
                ...st,
                done: nextCompleted
            }));

            const updated = this.repository.update(params.id, {
                completed: nextCompleted,
                completedAt: nextCompleted ? new Date().toISOString() : '',
                subTasks: nextSubTasks
            });

            return { status: 200, body: { milestone: updated } };
        });

        // Add a small actionable sub-task inside a milestone
        this.registerRoute('POST', '/milestones/:id/subtasks', async ({ params, body }) => {
            const milestone = this.repository.findById(params.id);
            if (!milestone) {
                return { status: 404, body: { error: 'Không tìm thấy chặng mục tiêu' } };
            }
            const text = String(body.text || '').trim();
            if (!text) {
                return { status: 400, body: { error: 'Nội dung bước nhỏ không được để trống' } };
            }

            const nextSubTasks = [
                ...milestone.subTasks,
                { id: crypto.randomUUID(), text, done: false }
            ];

            // Adding an undone sub-task to a completed milestone re-opens it accurately
            const updated = this.repository.update(params.id, {
                subTasks: nextSubTasks,
                completed: false,
                completedAt: ''
            });
            return { status: 201, body: { milestone: updated } };
        });

        // Tick / untick a specific sub-task (auto-completes milestone when all sub-tasks are ticked!)
        this.registerRoute('POST', '/milestones/:id/subtasks/:subId/toggle', async ({ params }) => {
            const milestone = this.repository.findById(params.id);
            if (!milestone) {
                return { status: 404, body: { error: 'Không tìm thấy chặng mục tiêu' } };
            }

            const nextSubTasks = milestone.subTasks.map((st) =>
                st.id === params.subId ? { ...st, done: !st.done } : st
            );

            const allDone = nextSubTasks.length > 0 && nextSubTasks.every((st) => st.done);
            const updated = this.repository.update(params.id, {
                subTasks: nextSubTasks,
                completed: allDone,
                completedAt: allDone ? milestone.completedAt || new Date().toISOString() : ''
            });

            return { status: 200, body: { milestone: updated } };
        });

        // Remove a specific sub-task
        this.registerRoute('DELETE', '/milestones/:id/subtasks/:subId', async ({ params }) => {
            const milestone = this.repository.findById(params.id);
            if (!milestone) {
                return { status: 404, body: { error: 'Không tìm thấy chặng mục tiêu' } };
            }

            const nextSubTasks = milestone.subTasks.filter((st) => st.id !== params.subId);
            const allDone = nextSubTasks.length > 0 ? nextSubTasks.every((st) => st.done) : milestone.completed;
            const updated = this.repository.update(params.id, {
                subTasks: nextSubTasks,
                completed: allDone,
                completedAt: allDone ? milestone.completedAt || new Date().toISOString() : ''
            });

            return { status: 200, body: { milestone: updated } };
        });

        // Reorder a milestone up or down on the journey path
        this.registerRoute('POST', '/milestones/:id/reorder', async ({ params, body }) => {
            const target = this.repository.findById(params.id);
            if (!target) {
                return { status: 404, body: { error: 'Không tìm thấy chặng mục tiêu' } };
            }

            const siblings = this.repository.findByJourney(target.journeyId);
            const idx = siblings.findIndex((m) => m.id === target.id);
            const swapIdx = body.direction === 'up' ? idx - 1 : idx + 1;

            if (swapIdx >= 0 && swapIdx < siblings.length) {
                const temp = siblings[idx];
                siblings[idx] = siblings[swapIdx];
                siblings[swapIdx] = temp;
                siblings.forEach((m, i) => {
                    this.repository.update(m.id, { order: i + 1 });
                });
            }

            return {
                status: 200,
                body: { milestones: this.repository.findByJourney(target.journeyId) }
            };
        });

        // Delete a single milestone and re-normalize order
        this.registerRoute('DELETE', '/milestones/:id', async ({ params }) => {
            const target = this.repository.findById(params.id);
            if (!target) {
                return { status: 404, body: { error: 'Không tìm thấy chặng mục tiêu' } };
            }
            const journeyId = target.journeyId;
            this.repository.delete(params.id);

            this.repository.findByJourney(journeyId).forEach((m, idx) => {
                this.repository.update(m.id, { order: idx + 1 });
            });

            return { status: 200, body: { deleted: true } };
        });

        // Cascade delete all milestones for a deleted journey
        this.registerRoute('DELETE', '/milestones/by-journey/:journeyId', async ({ params }) => {
            const removed = this.repository.deleteWhere((m) => m.journeyId === params.journeyId);
            return { status: 200, body: { removed } };
        });
    }
}

module.exports = MilestoneService;
