import { createClient, RedisClientType } from "redis"
import { REDIS_URI } from "../../config.js"

export class CacheService {
    private readonly client: RedisClientType
    constructor() {
        this.client = createClient({ url: REDIS_URI })
        this.connect()
    }

    async connect() {
        try {
            await this.client.connect()
            console.log(`Redis connected successfully`);
        } catch (error) {
            console.error("Error connecting to Redis:", error)
        }
    }


    async Set({ key, value, ttl = undefined }: { key: string; value: any; ttl?: number | undefined }) {
        if (typeof value == 'object') {
            value = JSON.stringify(value)
        }
        return this.client.set(key, value, { ...(ttl ? { EX: ttl } : {}) })
    }

    async Get({ key }: { key: string }) {
        let value = await this.client.get(key)
        try {
            return value = JSON.parse(value as string)
        } catch (error) {
            return value
        }
    }

    async MGet({ key1, key2 }: { key1: string; key2: string }) {
        return await this.client.mGet([key1, key2])
    }

    async Exist({ key }: { key: string }) {
        return await this.client.exists(key)
    }

    async Update({ key, value, ttl = undefined }: { key: string; value: any; ttl?: number }) {
        if (!await this.Exist({ key })) {
            return 0
        }
        return await this.Set({ key, value, ttl })
    }

    async Del({ key }: { key: string | string[] }) {
        return await this.client.del(key)
    }

    async Keys({ prefix }: { prefix: string }) {
        return await this.client.keys(`${prefix}*`)
    }

    async Ttl({ key }: { key: string }) {
        return await this.client.ttl(key)
    }

    async Expire({ key, ttl }: { key: string; ttl: number }) {
        return await this.client.expire(key, ttl)
    }

    async Incr({ key }: { key: string }) {
        return await this.client.incr(key)
    }

    async IncrBy({ key, incrby = 1 }: { key: string; incrby?: number }) {
        return await this.client.incrBy(key, incrby)
    }

    async Decr({ key }: { key: string }) {
        return await this.client.decr(key)
    }

    async sAdd({ key, value }: { key: string, value: string }) {
        return await this.client.sAdd(key, value)
    }

    async sRem({ key, value }: { key: string, value: string }) {
        return await this.client.sRem(key, value)
    }

    async sMembers({ key }: { key: string }) {
        return await this.client.sMembers(key)
    }

    async sCard({ key }: { key: string }) {
        return await this.client.sCard(key)
    }


}

export const cacheService = new CacheService()