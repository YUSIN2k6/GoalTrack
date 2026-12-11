/**
 * @file BaseRepository.js
 * @description High-performance Object-Oriented Repository using in-memory RAM cache,
 * O(1) Map lookup, compact 1-line JSON persistence, and debounced async disk flush.
 */

const fs = require('fs');
const path = require('path');

class BaseRepository {
    /**
     * @param {string} dataFilePath - Absolute path to the JSON storage file.
     * @param {Function} EntityClass - Domain entity constructor (extends BaseEntity).
     */
    constructor(dataFilePath, EntityClass) {
        this.dataFilePath = dataFilePath;
        this.EntityClass = EntityClass;
        this._cache = null;
        this._indexMap = new Map();
        this._flushTimer = null;
        this._isDirty = false;

        this._ensureStorageExists();
        this._loadCache();
    }

    /** @private */
    _ensureStorageExists() {
        const dir = path.dirname(this.dataFilePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        if (!fs.existsSync(this.dataFilePath)) {
            fs.writeFileSync(this.dataFilePath, '[]', 'utf8');
        }
    }

    /** @private */
    _loadCache() {
        const raw = fs.readFileSync(this.dataFilePath, 'utf8').replace(/^\uFEFF/, '').trim();
        const records = JSON.parse(raw || '[]');
        this._cache = records.map((item) => new this.EntityClass(item));
        this._rebuildIndex();
    }

    /** @private */
    _rebuildIndex() {
        this._indexMap.clear();
        for (const entity of this._cache) {
            this._indexMap.set(entity.id, entity);
        }
    }

    /** @private */
    _serializeCompact() {
        const plain = this._cache.map((item) =>
            typeof item.toJSON === 'function' ? item.toJSON() : item
        );
        return JSON.stringify(plain);
    }

    /** @private */
    _scheduleFlush() {
        this._isDirty = true;
        if (this._flushTimer) clearTimeout(this._flushTimer);
        this._flushTimer = setTimeout(() => {
            this._flushTimer = null;
            if (!this._isDirty) return;
            this._isDirty = false;
            fs.promises.writeFile(this.dataFilePath, this._serializeCompact(), 'utf8').catch((err) => {
                console.error(`Async flush error (${this.dataFilePath}):`, err);
            });
        }, 60);
    }

    /**
     * Synchronously flush any pending writes to disk during graceful shutdown.
     */
    flushSync() {
        if (this._flushTimer) {
            clearTimeout(this._flushTimer);
            this._flushTimer = null;
        }
        if (this._isDirty) {
            this._isDirty = false;
            fs.writeFileSync(this.dataFilePath, this._serializeCompact(), 'utf8');
        }
    }

    /** @returns {Array<Object>} */
    findAll() {
        return [...this._cache];
    }

    /** @returns {Object|null} */
    findById(id) {
        return this._indexMap.get(id) || null;
    }

    /** @returns {Object} */
    create(data) {
        const entity = data instanceof this.EntityClass ? data : new this.EntityClass(data);
        this._cache.push(entity);
        this._indexMap.set(entity.id, entity);
        this._scheduleFlush();
        return entity;
    }

    /** @returns {Object|null} */
    update(id, patch) {
        const existing = this._indexMap.get(id);
        if (!existing) return null;

        const current = existing.toJSON();
        const updated = new this.EntityClass({
            ...current,
            ...patch,
            id: current.id,
            createdAt: current.createdAt
        });
        updated.touch();

        const index = this._cache.indexOf(existing);
        if (index !== -1) this._cache[index] = updated;
        this._indexMap.set(id, updated);
        this._scheduleFlush();
        return updated;
    }

    /** @returns {boolean} */
    delete(id) {
        const existing = this._indexMap.get(id);
        if (!existing) return false;
        this._indexMap.delete(id);
        this._cache = this._cache.filter((item) => item.id !== id);
        this._scheduleFlush();
        return true;
    }

    /**
     * Delete all entities matching a predicate function.
     * @param {Function} predicate - Returns true for items to delete.
     * @returns {number} Count of deleted items.
     */
    deleteWhere(predicate) {
        const before = this._cache.length;
        this._cache = this._cache.filter((item) => !predicate(item));
        const removed = before - this._cache.length;
        if (removed > 0) {
            this._rebuildIndex();
            this._scheduleFlush();
        }
        return removed;
    }
}

module.exports = BaseRepository;
