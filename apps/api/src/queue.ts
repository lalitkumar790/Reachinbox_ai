import { Queue } from "bullmq";
import IORedis from "ioredis";
export const connection = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379",{maxRetriesPerRequest:null});
export const emailQueue = new Queue("email-delivery",{connection,defaultJobOptions:{attempts:5,backoff:{type:"exponential",delay:3000},removeOnComplete:{age:604800,count:10000},removeOnFail:{age:2592000}}});
