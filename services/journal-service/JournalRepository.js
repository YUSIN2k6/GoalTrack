/**
 * @file JournalRepository.js
 * @description Repository persisting JournalEntry entities in `data/journals.json`.
 */

const path = require('path');
const BaseRepository = require('../../shared/BaseRepository');
const JournalEntry = require('./JournalEntry');

class JournalRepository extends BaseRepository {
    /**
     * @param {string} [dataDir]
     */
    constructor(dataDir = path.join(process.cwd(), 'data')) {
        super(path.join(dataDir, 'journals.json'), JournalEntry);
    }
}

module.exports = JournalRepository;
