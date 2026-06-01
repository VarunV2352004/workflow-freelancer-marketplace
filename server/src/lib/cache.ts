import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

let redis: Redis | null = null;
let redisWarningShown = false;

if (process.env.DISABLE_CACHE !== 'true') {
    redis = new Redis(redisUrl, {
        enableAutoPipelining: true,
        maxRetriesPerRequest: 1,
        retryStrategy() {
            // Don't retry - just fail immediately
            return null;
        },
        lazyConnect: true,
        enableOfflineQueue: false,
    });

    // Completely silence all error events
    redis.on('error', () => {
        // Silently ignore all Redis errors
    });

    // Try to connect, but don't fail if it doesn't work
    redis.connect().catch(() => {
        if (!redisWarningShown) {
            console.log('ℹ️  Redis is not available. Running without cache.');
            redisWarningShown = true;
        }
        redis = null;
    });
}

export { redis };

export const createCacheKey = (parts: Array<string | number>) => parts.join(':');

export const cache = {
    async get<T>(key: string): Promise<T | null> {
        if (!redis) return null;
        try {
            const value = await redis.get(key);
            return value ? (JSON.parse(value) as T) : null;
        } catch (error) {
            return null;
        }
    },
    async set(key: string, value: unknown, ttlSeconds = 60) {
        if (!redis) return;
        try {
            await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
        } catch (error) {
            // Silently fail if Redis is unavailable
        }
    },
    async del(pattern: string) {
        if (!redis) return;
        try {
            const keys = await redis.keys(pattern);
            if (keys.length) {
                await redis.del(keys);
            }
        } catch (error) {
            // Silently fail if Redis is unavailable
        }
    },
};

