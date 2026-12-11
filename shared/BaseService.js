/**
 * @file BaseService.js
 * @description Base HTTP Microservice class using Node.js native `http` module.
 * Provides OOP route registration, JSON parsing, CORS headers, and lifecycle control.
 */

const http = require('http');
const { URL } = require('url');

class BaseService {
    /**
     * @param {string} name - Microservice identifier.
     * @param {number} port - Local TCP port.
     */
    constructor(name, port) {
        this.name = name;
        this.port = port;
        this.routes = [];
        this.server = null;

        this.registerRoute('GET', '/health', async () => ({
            status: 200,
            body: { service: this.name, status: 'healthy', port: this.port }
        }));
    }

    /**
     * Register an HTTP route supporting path params (e.g., `/journeys/:id`).
     * @param {string} method - HTTP verb.
     * @param {string} pattern - Route path pattern.
     * @param {Function} handler - Async handler receiving ({ params, query, body }).
     */
    registerRoute(method, pattern, handler) {
        const paramNames = [];
        const regexPath = pattern.replace(/:([a-zA-Z0-9_]+)/g, (_, key) => {
            paramNames.push(key);
            return '([^/]+)';
        });
        this.routes.push({
            method: method.toUpperCase(),
            pattern,
            regex: new RegExp(`^${regexPath}$`),
            paramNames,
            handler
        });
    }

    /** @private */
    _parseBody(req) {
        return new Promise((resolve, reject) => {
            let raw = '';
            req.on('data', (chunk) => { raw += chunk; });
            req.on('end', () => {
                if (!raw.trim()) return resolve({});
                try {
                    resolve(JSON.parse(raw));
                } catch (_err) {
                    reject(new Error('Invalid JSON payload'));
                }
            });
            req.on('error', reject);
        });
    }

    /** @private */
    _sendJson(res, statusCode, payload) {
        res.writeHead(statusCode, {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        });
        res.end(JSON.stringify(payload));
    }

    /** @private */
    async _handleRequest(req, res) {
        if (req.method === 'OPTIONS') return this._sendJson(res, 204, {});

        const parsedUrl = new URL(req.url, `http://127.0.0.1:${this.port}`);
        const pathname = parsedUrl.pathname;
        const query = Object.fromEntries(parsedUrl.searchParams.entries());

        for (const route of this.routes) {
            if (route.method !== req.method) continue;
            const match = pathname.match(route.regex);
            if (!match) continue;

            const params = {};
            route.paramNames.forEach((name, idx) => {
                params[name] = decodeURIComponent(match[idx + 1]);
            });

            try {
                const body = ['POST', 'PUT', 'PATCH'].includes(req.method)
                    ? await this._parseBody(req)
                    : {};
                const result = await route.handler({ params, query, body });
                return this._sendJson(res, result.status || 200, result.body);
            } catch (error) {
                return this._sendJson(res, error.statusCode || 400, {
                    error: error.message || 'Internal service error',
                    service: this.name
                });
            }
        }

        return this._sendJson(res, 404, {
            error: `Route not found: ${req.method} ${pathname}`,
            service: this.name
        });
    }

    /** Start microservice HTTP server */
    start() {
        return new Promise((resolve, reject) => {
            this.server = http.createServer((req, res) => this._handleRequest(req, res));
            this.server.on('error', reject);
            this.server.listen(this.port, '127.0.0.1', resolve);
        });
    }

    /** Gracefully stop server and flush repository */
    stop() {
        if (this.repository && typeof this.repository.flushSync === 'function') {
            this.repository.flushSync();
        }
        return new Promise((resolve) => {
            if (!this.server) return resolve();
            this.server.close(() => resolve());
        });
    }
}

module.exports = BaseService;
