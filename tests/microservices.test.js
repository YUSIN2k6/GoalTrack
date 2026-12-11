/**
 * @file microservices.test.js
 * @description Automated integration tests for Goaltrack's ApiGateway and 4 OOP Microservices
 * (JourneyService, MilestoneService, JournalService, AnalyticsService).
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ServiceClient = require('../shared/ServiceClient');
const ApiGateway = require('../gateway/ApiGateway');

async function runTests() {
    const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'goaltrack-test-'));
    const gateway = new ApiGateway({
        gatewayPort: 4600,
        baseServicePort: 4601,
        dataDir: tempDataDir
    });
    const client = new ServiceClient('http://127.0.0.1:4600');

    try {
        console.log('1. Starting Goaltrack ApiGateway and 4 Microservices...');
        await gateway.start();

        const health = await client.get('/api/health');
        assert.strictEqual(health.gateway, 'healthy');
        assert.strictEqual(health.services.length, 4);

        console.log('2. Creating TOEIC 600+ Goal Journey with initial small milestones...');
        const createRes = await client.post('/api/journeys', {
            title: 'Đạt đầu ra môn Tiếng Anh 600+ TOEIC',
            category: 'Học tập & Ngoại ngữ',
            motivation: 'Ra trường đúng hạn',
            reward: 'Đi du lịch Đà Lạt',
            targetDate: '2027-06-01',
            initialMilestones: [
                { title: 'Chặng 1: Ôn 600 từ vựng TOEIC cốt lõi' },
                { title: 'Chặng 2: Luyện nghe Part 1 & Part 2 đạt 80%' },
                { title: 'Chặng 3: Giải 5 đề ETS bấm giờ 120 phút' }
            ]
        });
        const journeyId = createRes.journey.id;

        const detail1 = await client.get(`/api/analytics/journey/${journeyId}`);
        assert.strictEqual(detail1.milestones.length, 3);
        assert.strictEqual(detail1.journey.progressPercent, 0);
        assert.strictEqual(detail1.journey.activeMilestone.title, 'Chặng 1: Ôn 600 từ vựng TOEIC cốt lõi');

        console.log('3. Testing Sub-Task checklist & auto-completion of Milestone 1...');
        const m1Id = detail1.milestones[0].id;
        const sub1 = await client.post(`/api/milestones/${m1Id}/subtasks`, { text: 'Học chủ đề Contracts & Marketing' });
        const sub2 = await client.post(`/api/milestones/${m1Id}/subtasks`, { text: 'Học chủ đề Finance & Accounting' });
        const s1Id = sub2.milestone.subTasks[0].id;
        const s2Id = sub2.milestone.subTasks[1].id;

        // Tick first sub-task -> partial progress > 0, milestone not yet complete
        await client.post(`/api/milestones/${m1Id}/subtasks/${s1Id}/toggle`, {});
        const midCheck = await client.get(`/api/analytics/journey/${journeyId}`);
        assert.ok(midCheck.journey.progressPercent > 0 && midCheck.journey.progressPercent < 34);
        assert.strictEqual(midCheck.milestones[0].completed, false);

        // Tick second sub-task -> Milestone 1 auto-completes, active checkpoint advances to Milestone 2!
        await client.post(`/api/milestones/${m1Id}/subtasks/${s2Id}/toggle`, {});
        const afterM1 = await client.get(`/api/analytics/journey/${journeyId}`);
        assert.strictEqual(afterM1.milestones[0].completed, true);
        assert.strictEqual(afterM1.journey.activeMilestone.title, 'Chặng 2: Luyện nghe Part 1 & Part 2 đạt 80%');

        console.log('4. Testing direct Milestone tick, Journal note, and cascade delete...');
        await client.post(`/api/milestones/${detail1.milestones[1].id}/toggle`, {});
        await client.post(`/api/milestones/${detail1.milestones[2].id}/toggle`, {});

        await client.post('/api/journals', {
            journeyId,
            tag: 'Tiến bộ',
            content: 'Đã thi thử đạt 635 điểm TOEIC!'
        });

        const overview = await client.get('/api/analytics/overview');
        assert.strictEqual(overview.kpis.completedJourneys, 1);
        assert.strictEqual(overview.journeys[0].progressPercent, 100);
        assert.strictEqual(overview.journeys[0].isCompleted, true);

        // Cascade delete journey
        await client.delete(`/api/journeys/${journeyId}`);
        const afterDelete = await client.get('/api/analytics/overview');
        assert.strictEqual(afterDelete.kpis.totalJourneys, 0);
        assert.strictEqual(afterDelete.kpis.totalMilestones, 0);
        assert.strictEqual(afterDelete.kpis.journalCount, 0);

        console.log('ALL GOALTRACK MICROSERVICE TESTS PASSED!');
    } finally {
        await gateway.stop();
        fs.rmSync(tempDataDir, { recursive: true, force: true });
    }
}

runTests().catch((err) => {
    console.error('TEST FAILED:', err);
    process.exit(1);
});
