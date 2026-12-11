/**
 * @file ApiGateway.js
 * @description Central API Gateway orchestrating Goaltrack's 4 domain microservices
 * (JourneyService, MilestoneService, JournalService, AnalyticsService) on localhost.
 */

const http = require('http');
const { URL } = require('url');

const JourneyService = require('../services/journey-service/JourneyService');
const MilestoneService = require('../services/milestone-service/MilestoneService');
const JournalService = require('../services/journal-service/JournalService');
const AnalyticsService = require('../services/analytics-service/AnalyticsService');

class ApiGateway {
    /**
     * @param {Object} [options={}]
     */
    constructor(options = {}) {
        this.port = options.gatewayPort || 4500;
        const basePort = options.baseServicePort || 4501;
        const dataDir = options.dataDir;

        this.ports = {
            journey: basePort,
            milestone: basePort + 1,
            journal: basePort + 2,
            analytics: basePort + 3
        };

        this.services = [
            new MilestoneService({ port: this.ports.milestone, dataDir }),
            new JournalService({ port: this.ports.journal, dataDir }),
            new JourneyService({
                port: this.ports.journey,
                milestoneServicePort: this.ports.milestone,
                journalServicePort: this.ports.journal,
                dataDir
            }),
            new AnalyticsService({
                port: this.ports.analytics,
                journeyServicePort: this.ports.journey,
                milestoneServicePort: this.ports.milestone,
                journalServicePort: this.ports.journal
            })
        ];

        this.server = null;
    }

    /** @private */
    _resolveTarget(pathname) {
        const routes = [
            { prefix: '/api/journeys', port: this.ports.journey, strip: '/api' },
            { prefix: '/api/milestones', port: this.ports.milestone, strip: '/api' },
            { prefix: '/api/journals', port: this.ports.journal, strip: '/api' },
            { prefix: '/api/analytics', port: this.ports.analytics, strip: '/api' }
        ];

        for (const entry of routes) {
            if (pathname.startsWith(entry.prefix)) {
                return {
                    targetPort: entry.port,
                    targetPath: pathname.slice(entry.strip.length)
                };
            }
        }
        return null;
    }

    /** @private */
    _proxyRequest(req, res) {
        if (req.method === 'OPTIONS') {
            res.writeHead(204, {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type'
            });
            return res.end();
        }

        const parsedUrl = new URL(req.url, `http://127.0.0.1:${this.port}`);

        if (parsedUrl.pathname === '/api/health') {
            res.writeHead(200, {
                'Content-Type': 'application/json; charset=utf-8',
                'Access-Control-Allow-Origin': '*'
            });
            return res.end(
                JSON.stringify({
                    gateway: 'healthy',
                    port: this.port,
                    services: this.services.map((s) => ({ name: s.name, port: s.port }))
                })
            );
        }

        const target = this._resolveTarget(parsedUrl.pathname);
        if (!target) {
            res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
            return res.end(JSON.stringify({ error: `Unknown API route: ${parsedUrl.pathname}` }));
        }

        const proxyReq = http.request(
            {
                hostname: '127.0.0.1',
                port: target.targetPort,
                path: `${target.targetPath}${parsedUrl.search}`,
                method: req.method,
                headers: { ...req.headers, host: `127.0.0.1:${target.targetPort}` }
            },
            (proxyRes) => {
                res.writeHead(proxyRes.statusCode, {
                    ...proxyRes.headers,
                    'Access-Control-Allow-Origin': '*'
                });
                proxyRes.pipe(res, { end: true });
            }
        );

        proxyReq.on('error', (err) => {
            res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: `Microservice unavailable: ${err.message}` }));
        });

        req.pipe(proxyReq, { end: true });
    }

    /** Start all 4 microservices and API Gateway */
    async start() {
        await Promise.all(this.services.map((s) => s.start()));
        await new Promise((resolve, reject) => {
            this.server = http.createServer((req, res) => this._proxyRequest(req, res));
            this.server.on('error', reject);
            this.server.listen(this.port, '127.0.0.1', resolve);
        });
    }

    /** Gracefully shut down Gateway and all microservices */
    async stop() {
        await new Promise((resolve) => {
            if (!this.server) return resolve();
            this.server.close(() => resolve());
        });
        await Promise.all(this.services.map((s) => s.stop()));
    }
}

module.exports = ApiGateway;
