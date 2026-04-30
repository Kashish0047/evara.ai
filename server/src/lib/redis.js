import Redis from 'ioredis'
import dotenv from 'dotenv'
dotenv.config()

let redis

if (process.env.UPSTASH_REDIS_URL) {
  redis = new Redis(process.env.UPSTASH_REDIS_URL, {
    tls: {},
    maxRetriesPerRequest: 3,
    retryStrategy: (times) => Math.min(times * 100, 3000),
  })
  redis.on('error', (err) => console.warn('[Redis] Connection error:', err.message))
  redis.on('connect', () => console.log('✅ Redis connected'))
} else {
  // In-memory fallback for development (no Redis needed to start)
  const store = new Map()
  redis = {
    get: async (k) => store.get(k) || null,
    set: async (k, v, ...args) => { store.set(k, v); return 'OK' },
    setex: async (k, ttl, v) => { store.set(k, v); setTimeout(() => store.delete(k), ttl * 1000); return 'OK' },
    del: async (k) => { store.delete(k); return 1 },
    incr: async (k) => { const v = (store.get(k) || 0) + 1; store.set(k, v); return v },
  }
  console.log('⚠️  Redis running in memory-fallback mode (set UPSTASH_REDIS_URL for production)')
}

export default redis
