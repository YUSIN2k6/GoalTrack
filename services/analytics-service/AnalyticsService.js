/**
 * @file AnalyticsService.js
 * @description Analytics Microservice aggregating JourneyService, MilestoneService,
 * and JournalService to compute weighted progress rings, countdowns, active checkpoints,
 * and Today's Focus queue. Runs on local HTTP port 4504.
 */

const BaseService = require('../../shared/BaseService');
const ServiceClient = require('../../shared/ServiceClient');

class AnalyticsService extends BaseService {
    /**
     * @param {Object} [options={}]
     */
    constructor(options = {}) {
        super('analytics-service', options.port || 4504);
        this.journeyClient = new ServiceClient(`http://127.0.0.1:${options.journeyServicePort || 4501}`);
        this.milestoneClient = new ServiceClient(`http://127.0.0.1:${options.milestoneServicePort || 4502}`);
        this.journalClient = new ServiceClient(`http://127.0.0.1:${options.journalServicePort || 4503}`);
        this._registerRoutes();
    }

    /**
     * Compute rich metrics for a single journey and its ordered milestones.
     * @private
     */
    _enrichJourney(journey, milestones) {
        const totalMilestones = milestones.length;
        let completedMilestones = 0;
        let totalSubTasks = 0;
        let completedSubTasks = 0;
        let weightedSum = 0;

        for (const m of milestones) {
            if (m.completed) completedMilestones++;
            const subs = m.subTasks || [];
            totalSubTasks += subs.length;
            const doneSubs = subs.filter((s) => s.done).length;
            completedSubTasks += doneSubs;

            if (m.completed) {
                weightedSum += 1;
            } else if (subs.length > 0) {
                weightedSum += doneSubs / subs.length;
            }
        }

        const progressPercent = totalMilestones > 0 ? Math.round((weightedSum / totalMilestones) * 100) : 0;
        const activeMilestone = milestones.find((m) => !m.completed) || null;
        const isCompleted = totalMilestones > 0 && completedMilestones === totalMilestones;

        let daysRemaining = null;
        if (journey.targetDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const target = new Date(`${journey.targetDate}T00:00:00`);
            daysRemaining = Math.round((target.getTime() - today.getTime()) / 86400000);
        }

        return {
            ...journey,
            totalMilestones,
            completedMilestones,
            totalSubTasks,
            completedSubTasks,
            progressPercent,
            activeMilestone,
            isCompleted,
            daysRemaining
        };
    }

    /** @private */
    _registerRoutes() {
        // Overview of all Goal Journeys, KPIs, and Today's Focus queue
        this.registerRoute('GET', '/analytics/overview', async () => {
            const [jRes, mRes, logRes] = await Promise.all([
                this.journeyClient.get('/journeys'),
                this.milestoneClient.get('/milestones'),
                this.journalClient.get('/journals')
            ]);

            const journeys = jRes.journeys || [];
            const allMilestones = mRes.milestones || [];
            const journals = logRes.entries || [];

            const milestonesByJourney = {};
            for (const m of allMilestones) {
                if (!milestonesByJourney[m.journeyId]) milestonesByJourney[m.journeyId] = [];
                milestonesByJourney[m.journeyId].push(m);
            }

            const enrichedJourneys = journeys.map((j) => {
                const list = (milestonesByJourney[j.id] || []).sort((a, b) => a.order - b.order);
                return this._enrichJourney(j, list);
            });

            // Build Focus Queue: active checkpoint of every unfinished journey
            const focusItems = enrichedJourneys
                .filter((j) => !j.isCompleted && j.activeMilestone)
                .map((j) => ({
                    journeyId: j.id,
                    journeyTitle: j.title,
                    journeyColor: j.color,
                    journeyCategory: j.category,
                    progressPercent: j.progressPercent,
                    milestone: j.activeMilestone
                }));

            const totalJourneys = enrichedJourneys.length;
            const completedJourneys = enrichedJourneys.filter((j) => j.isCompleted).length;
            const totalMilestones = allMilestones.length;
            const completedMilestones = allMilestones.filter((m) => m.completed).length;
            const avgProgress =
                totalJourneys > 0
                    ? Math.round(
                          enrichedJourneys.reduce((s, j) => s + j.progressPercent, 0) / totalJourneys
                      )
                    : 0;

            return {
                status: 200,
                body: {
                    kpis: {
                        totalJourneys,
                        completedJourneys,
                        totalMilestones,
                        completedMilestones,
                        avgProgress,
                        journalCount: journals.length
                    },
                    journeys: enrichedJourneys,
                    focusItems,
                    recentJournals: journals.slice(0, 5)
                }
            };
        });

        // Detailed roadmap payload for a single journey
        this.registerRoute('GET', '/analytics/journey/:id', async ({ params }) => {
            const [jRes, mRes, logRes] = await Promise.all([
                this.journeyClient.get(`/journeys/${params.id}`),
                this.milestoneClient.get(`/milestones?journeyId=${encodeURIComponent(params.id)}`),
                this.journalClient.get(`/journals?journeyId=${encodeURIComponent(params.id)}`)
            ]);

            const milestones = mRes.milestones || [];
            const enriched = this._enrichJourney(jRes.journey, milestones);

            return {
                status: 200,
                body: {
                    journey: enriched,
                    milestones,
                    journals: logRes.entries || []
                }
            };
        });
    }
}

module.exports = AnalyticsService;
