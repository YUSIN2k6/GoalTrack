/**
 * @file ServiceClient.js
 * @description Lightweight OOP HTTP client for inter-microservice communication.
 */

const http = require('http');

class ServiceClient {
    /**
     * @param {string} baseUrl - Target microservice base URL.
     */
    constructor(baseUrl) {
        this.baseUrl = baseUrl.replace(/\/+$/, '');
    }

    /**
     * Execute an HTTP JSON request.
     * @param {string} method - HTTP verb.
     * @param {string} path - Endpoint path.
     * @param {Object|null} [payload=null] - JSON payload.
     * @returns {Promise<Object>}
     */
    request(method, path, payload = null) {
        return new Promise((resolve, reject) => {
            const url = new URL(`${this.baseUrl}${path}`);
            const bodyString = payload ? JSON.stringify(payload) : null;

            const options = {
                hostname: url.hostname,
                port: url.port,
                path: `${url.pathname}${url.search}`,
                method: method.toUpperCase(),
                headers: { 'Content-Type': 'application/json; charset=utf-8' }
            };

            if (bodyString) {
                options.headers['Content-Length'] = Buffer.byteLength(bodyString);
            }

            const req = http.request(options, (res) => {
                let raw = '';
                res.on('data', (chunk) => { raw += chunk; });
                res.on('end', () => {
                    try {
                        const parsed = raw ? JSON.parse(raw) : {};
                        if (res.statusCode >= 400) {
                            const err = new Error(parsed.error || `HTTP ${res.statusCode}`);
                            err.statusCode = res.statusCode;
                            return reject(err);
                        }
                        resolve(parsed);
                    } catch (_e) {
                        reject(new Error(`Invalid JSON from ${this.baseUrl}${path}`));
                    }
                });
            });

            req.on('error', reject);
            if (bodyString) req.write(bodyString);
            req.end();
        });
    }

    get(path) { return this.request('GET', path); }
    post(path, payload) { return this.request('POST', path, payload); }
    delete(path) { return this.request('DELETE', path); }
}

module.exports = ServiceClient;
