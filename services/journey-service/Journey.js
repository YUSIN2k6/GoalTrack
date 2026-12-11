/**
 * @file Journey.js
 * @description Domain entity representing a Macro Goal Journey (e.g., "Đạt TOEIC 600+").
 */

const BaseEntity = require('../../shared/BaseEntity');

class Journey extends BaseEntity {
    /**
     * @param {Object} [data={}] - Journey properties.
     */
    constructor(data = {}) {
        super(data);
        this.title = String(data.title || 'Mục tiêu mới').trim();
        this.category = String(data.category || 'Học tập & Ngoại ngữ').trim();
        this.motivation = String(data.motivation || '').trim();
        this.reward = String(data.reward || '').trim();
        this.startDate = data.startDate || new Date().toISOString().slice(0, 10);
        this.targetDate = data.targetDate || '';
        this.color = data.color || '#4F46E5';
        this.isPinned = Boolean(data.isPinned);
    }
}

module.exports = Journey;
