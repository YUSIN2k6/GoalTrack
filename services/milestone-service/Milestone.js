/**
 * @file Milestone.js
 * @description Domain entity representing a Checkpoint / Sub-Goal along a Journey Roadmap,
 * containing optional bite-sized checklist items (`subTasks`).
 */

const crypto = require('crypto');
const BaseEntity = require('../../shared/BaseEntity');

class Milestone extends BaseEntity {
    /**
     * @param {Object} [data={}] - Milestone properties.
     */
    constructor(data = {}) {
        super(data);
        this.journeyId = String(data.journeyId || '').trim();
        this.order = Math.max(1, Math.round(Number(data.order) || 1));
        this.title = String(data.title || 'Chặng mục tiêu nhỏ').trim();
        this.dueDate = data.dueDate || '';
        this.note = String(data.note || '').trim();
        this.subTasks = Array.isArray(data.subTasks)
            ? data.subTasks.map((st) => ({
                  id: st.id || crypto.randomUUID(),
                  text: String(st.text || '').trim(),
                  done: Boolean(st.done)
              }))
            : [];
        this.completed = Boolean(data.completed);
        this.completedAt = data.completedAt || '';
    }
}

module.exports = Milestone;
