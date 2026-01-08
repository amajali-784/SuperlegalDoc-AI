// Redis configuration for BullMQ
const { Queue, Worker } = require('bullmq');

// Always use in-memory queue for development
const useRedis = false;

// Redis connection options (not used in development)
const redisOptions = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  db: process.env.REDIS_DB || 0,
};

// Mock queue implementation for development
const documentQueue = {
  add: async (name, data) => {
    console.log(`In-memory queue: Adding job ${name} with data`, data);
    // In a real implementation, you would process the job here
    return { id: 'mock-job-id' };
  }
};

// Export null for other queues since they won't be used
const forensicQueue = null;
const ocrQueue = null;
const aiQueue = null;

module.exports = {
  redisOptions,
  documentQueue,
  forensicQueue,
  ocrQueue,
  aiQueue,
  useRedis
};