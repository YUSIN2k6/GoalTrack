/**
 * @file BaseEntity.js
 * @description Base domain entity class providing UUID identity and audit timestamps
 * for all Goaltrack microservice domain models (Journey, Milestone, JournalEntry).
 */

const crypto = require('crypto');

class BaseEntity {
    /**
     * Initialize a domain entity with unique ID and timestamps.
     * @param {Object} [data={}] - Initial properties.
     */
    constructor(data = {}) {
        const now = new Date().toISOString();
        this.id = data.id || crypto.randomUUID();
        this.createdAt = data.createdAt || now;
        this.updatedAt = data.updatedAt || now;
    }

    /**
     * Refresh the updatedAt timestamp on modification.
     */
    touch() {
        this.updatedAt = new Date().toISOString();
    }

    /**
     * Serialize entity to a plain JSON-safe object.
     * @returns {Object}
     */
    toJSON() {
        return { ...this };
    }
}

module.exports = BaseEntity;
