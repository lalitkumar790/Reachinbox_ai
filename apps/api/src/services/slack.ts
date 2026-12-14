import { db } from "../db/pool";
export async function notifyRateLimit(userId:string,sender:string,nextAt:number){
 const {rows}=await db.query("SELECT access_token FROM slack_connections WHERE user_id=$1",[userId]);
 if(!rows[0]) return;
 const response=await fetch(rows[0].access_token,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:`ReachInbox rate limit reached for ${sender}. Sending resumes at ${new Date(nextAt).toISOString()}.`})});
 if(!response.ok) throw new Error("Slack webhook notification failed");
}
