const { createClient } = require("redis");
const config = require("../config");

let client;
let connectPromise;
let disabledUntil = 0;

async function getRedisClient() {
    if (!config.redisEnabled) return null;
    if (Date.now() < disabledUntil) return null;

    if (!client) {
        client = createClient({
            url: config.redisUrl,
            socket: {
                connectTimeout: 1000,
                reconnectStrategy: false
            }
        });

        client.on("error", (error) => {
            disabledUntil = Date.now() + 30000;
            console.warn("[redis] Cache unavailable:", error.message);
        });
    }

    if (!client.isOpen) {
        connectPromise ||= client.connect().finally(() => {
            connectPromise = null;
        });

        try {
            await connectPromise;
        } catch (error) {
            disabledUntil = Date.now() + 30000;
            console.warn("[redis] Cache connection failed:", error.message);
            return null;
        }
    }

    return client;
}

async function getJson(key) {
    try {
        const redisClient = await getRedisClient();
        if (!redisClient) return null;

        const cached = await redisClient.get(key);
        return cached ? JSON.parse(cached) : null;
    } catch (error) {
        console.warn("[redis] Cache read failed:", error.message);
        return null;
    }
}

async function setJson(key, value, ttlSeconds = config.redisCacheTtlSeconds) {
    try {
        const redisClient = await getRedisClient();
        if (!redisClient) return;

        await redisClient.setEx(key, ttlSeconds, JSON.stringify(value));
    } catch (error) {
        console.warn("[redis] Cache write failed:", error.message);
    }
}

module.exports = {
    getJson,
    setJson
};
