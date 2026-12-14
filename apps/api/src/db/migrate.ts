import { db } from "./pool";
async function migrate(){ await db.query(`
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,avatar TEXT,created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS senders(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,email TEXT NOT NULL,created_at TIMESTAMPTZ DEFAULT now(),UNIQUE(user_id,email));
CREATE TABLE IF NOT EXISTS emails(id UUID PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),sender_id TEXT NOT NULL REFERENCES senders(id),recipient TEXT NOT NULL,subject TEXT NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','sending','sent','failed')),scheduled_at TIMESTAMPTZ NOT NULL,sent_at TIMESTAMPTZ,error TEXT,created_at TIMESTAMPTZ DEFAULT now(),idempotency_key TEXT UNIQUE NOT NULL);
CREATE INDEX IF NOT EXISTS emails_user_status_idx ON emails(user_id,status,scheduled_at);
CREATE TABLE IF NOT EXISTS slack_connections(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,access_token TEXT NOT NULL,team_name TEXT,created_at TIMESTAMPTZ DEFAULT now());
`); console.log("Database migrated"); await db.end(); }
migrate().catch(e=>{console.error(e);process.exit(1)});
