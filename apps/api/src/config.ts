import "dotenv/config";
const required = (key: string) => { const value=process.env[key]; if(!value) throw new Error(`Missing environment variable: ${key}`); return value; };
export const config = {
  port: Number(process.env.PORT ?? 4000), webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
  databaseUrl: required("DATABASE_URL"), redisUrl: required("REDIS_URL"), elasticUrl: process.env.ELASTICSEARCH_URL ?? "http://localhost:9200",
  sessionSecret: required("SESSION_SECRET"), googleClientId: process.env.GOOGLE_CLIENT_ID ?? "", googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  googleCallback: process.env.GOOGLE_CALLBACK_URL ?? "http://localhost:4000/auth/google/callback",
  smtpHost: process.env.SMTP_HOST ?? "smtp.ethereal.email", smtpPort: Number(process.env.SMTP_PORT ?? 587), smtpUser: process.env.SMTP_USER ?? "", smtpPass: process.env.SMTP_PASS ?? "",
  concurrency: Number(process.env.WORKER_CONCURRENCY ?? 5), minSendIntervalMs: Number(process.env.MIN_SEND_INTERVAL_MS ?? 2000),
  maxPerHour: Number(process.env.MAX_EMAILS_PER_HOUR_PER_SENDER ?? 100),
  slackClientId: process.env.SLACK_CLIENT_ID ?? "", slackClientSecret: process.env.SLACK_CLIENT_SECRET ?? "", slackRedirect: process.env.SLACK_REDIRECT_URI ?? ""
};
