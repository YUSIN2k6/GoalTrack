/**
 * @file JournalEntry.js
 * @description Domain entity representing a Journey reflection / study note along the path.
 */

const BaseEntity = require('../../shared/BaseEntity');

class JournalEntry extends BaseEntity {
    /**
     * @param {Object} [data={}]
     */
    constructor(data = {}) {
        super(data);
        this.journeyId = String(data.journeyId || '').trim();
        this.tag = String(data.tag || 'Tiến bộ').trim();
        this.content = String(data.content || '').trim();
    }
}

module.exports = JournalEntry;
