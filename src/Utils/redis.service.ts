import Redis from 'ioredis';
import { env } from '../Config/env.config';

const redisClient = new Redis(env.redisUrl, {
  maxRetriesPerRequest: 2,
  lazyConnect: true,
});

redisClient.on('error', (err) => {
  console.error('Redis error:', err.message);
});

export const redisService = {
  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await redisClient.set(key, value, 'EX', ttlSeconds);
    } else {
      await redisClient.set(key, value);
    }
  },

  async get(key: string): Promise<string | null> {
    return await redisClient.get(key);
  },

  async del(key: string): Promise<void> {
    await redisClient.del(key);
  },
};
