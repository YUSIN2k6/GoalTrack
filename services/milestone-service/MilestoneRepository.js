/**
 * @file MilestoneRepository.js
 * @description Repository persisting Milestone entities in `data/milestones.json`.
 */

const path = require('path');
const BaseRepository = require('../../shared/BaseRepository');
const Milestone = require('./Milestone');

class MilestoneRepository extends BaseRepository {
    /**
     * @param {string} [dataDir] - Custom data directory.
     */
    constructor(dataDir = path.join(process.cwd(), 'data')) {
        super(path.join(dataDir, 'milestones.json'), Milestone);
    }

    /**
     * Retrieve all milestones belonging to a specific journey ordered by roadmap sequence.
     * @param {string} journeyId
     * @returns {Array<Milestone>}
     */
    findByJourney(journeyId) {
        return this.findAll()
            .filter((m) => m.journeyId === journeyId)
            .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
    }
}

module.exports = MilestoneRepository;
