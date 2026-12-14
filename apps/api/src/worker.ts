import { Worker, Job, DelayedError } from "bullmq";
import { connection, emailQueue } from "./queue";
import { db } from "./db/pool";
import { sendMail } from "./services/mailer";
import { indexEmail } from "./services/search";
import { reserveHourly,reserveSpacing,shouldNotifyRateLimit } from "./services/limiter";
import { notifyRateLimit } from "./services/slack";
import { config } from "./config";
type Payload={emailId:string;userId:string;senderId:string;hourlyLimit?:number};
const worker=new Worker<Payload>("email-delivery",async(job:Job<Payload>)=>{
 const {emailId,userId,senderId}=job.data;
 const {rows}=await db.query("SELECT * FROM emails WHERE id=$1",[emailId]); const email=rows[0];
 if(!email||email.status==="sent"||email.status==="failed") return;
 if(new Date(email.scheduled_at).getTime()>Date.now()+1000){await job.moveToDelayed(new Date(email.scheduled_at).getTime(),job.token);throw new DelayedError();}
 const quota=await reserveHourly(senderId,emailId,job.data.hourlyLimit);
 if(!quota.allowed){const hour=Math.floor(Date.now()/3600000);if(await shouldNotifyRateLimit(senderId,hour)) await notifyRateLimit(userId,email.sender_id,quota.nextAt).catch(console.error);await job.moveToDelayed(quota.nextAt,job.token);throw new DelayedError();}
 if(!await reserveSpacing(senderId)){await job.moveToDelayed(Date.now()+config.minSendIntervalMs,job.token);throw new DelayedError();}
 await db.query("UPDATE emails SET status='sending' WHERE id=$1 AND status IN ('scheduled','sending')",[emailId]);
 try {
   const result=await sendMail(email.recipient,email.subject,email.body);
   const updated=await db.query("UPDATE emails SET status='sent',sent_at=now() WHERE id=$1 AND status='sending' RETURNING *",[emailId]);
   if(updated.rows[0]) await indexEmail(updated.rows[0]);
   console.info("Ethereal preview:",result.previewUrl);
 } catch(error) {
   const message=error instanceof Error?error.message:"Unknown SMTP error";
   if(job.attemptsMade+1>=Number(job.opts.attempts??1)){const updated=await db.query("UPDATE emails SET status='failed',error=$2 WHERE id=$1 RETURNING *",[emailId,message]);if(updated.rows[0]) await indexEmail(updated.rows[0]);}
   throw error;
 }
},{connection,concurrency:config.concurrency});
worker.on("failed",(job,error)=>console.error("Email job failed",job?.id,error.message));
console.log(`Email worker online (concurrency=${config.concurrency})`);
process.on("SIGTERM",async()=>{await worker.close();await emailQueue.close();await connection.quit();process.exit(0)});
