"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheService = exports.CacheService = void 0;
const redis_1 = require("redis");
const config_js_1 = require("../../config.js");
class CacheService {
    client;
    constructor() {
        this.client = (0, redis_1.createClient)({ url: config_js_1.REDIS_URI });
        this.connect();
    }
    async connect() {
        try {
            await this.client.connect();
            console.log(`Redis connected successfully`);
        }
        catch (error) {
            console.error("Error connecting to Redis:", error);
        }
    }
    async Set({ key, value, ttl = undefined }) {
        if (typeof value == 'object') {
            value = JSON.stringify(value);
        }
        return this.client.set(key, value, { ...(ttl ? { EX: ttl } : {}) });
    }
    async Get({ key }) {
        let value = await this.client.get(key);
        try {
            return value = JSON.parse(value);
        }
        catch (error) {
            return value;
        }
    }
    async MGet({ key1, key2 }) {
        return await this.client.mGet([key1, key2]);
    }
    async Exist({ key }) {
        return await this.client.exists(key);
    }
    async Update({ key, value, ttl = undefined }) {
        if (!await this.Exist({ key })) {
            return 0;
        }
        return await this.Set({ key, value, ttl });
    }
    async Del({ key }) {
        return await this.client.del(key);
    }
    async Keys({ prefix }) {
        return await this.client.keys(`${prefix}*`);
    }
    async Ttl({ key }) {
        return await this.client.ttl(key);
    }
    async Expire({ key, ttl }) {
        return await this.client.expire(key, ttl);
    }
    async Incr({ key }) {
        return await this.client.incr(key);
    }
    async IncrBy({ key, incrby = 1 }) {
        return await this.client.incrBy(key, incrby);
    }
    async Decr({ key }) {
        return await this.client.decr(key);
    }
    async sAdd({ key, value }) {
        return await this.client.sAdd(key, value);
    }
    async sRem({ key, value }) {
        return await this.client.sRem(key, value);
    }
    async sMembers({ key }) {
        return await this.client.sMembers(key);
    }
    async sCard({ key }) {
        return await this.client.sCard(key);
    }
}
exports.CacheService = CacheService;
exports.cacheService = new CacheService();
