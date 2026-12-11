/**
 * @file JourneyRepository.js
 * @description Repository persisting Journey entities in `data/journeys.json`.
 */

const path = require('path');
const BaseRepository = require('../../shared/BaseRepository');
const Journey = require('./Journey');

class JourneyRepository extends BaseRepository {
    /**
     * @param {string} [dataDir] - Custom data directory.
     */
    constructor(dataDir = path.join(process.cwd(), 'data')) {
        super(path.join(dataDir, 'journeys.json'), Journey);
    }
}

module.exports = JourneyRepository;
