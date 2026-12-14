import { db } from "../db/pool";
export async function notifyRateLimit(userId:string,sender:string,nextAt:number){
 const {rows}=await db.query("SELECT access_token,team_name FROM slack_connections WHERE user_id=$1",[userId]);
 if(!rows[0]) return;
 const response=await fetch("https://slack.com/api/chat.postMessage",{method:"POST",headers:{Authorization:`Bearer ${rows[0].access_token}`,"Content-Type":"application/json"},body:JSON.stringify({channel:rows[0].team_name,text:`ReachInbox rate limit reached for ${sender}. Sending resumes at ${new Date(nextAt).toISOString()}.`})});
 if(!response.ok) throw new Error("Slack notification request failed");
 const payload=await response.json() as {ok:boolean;error?:string}; if(!payload.ok) throw new Error(payload.error??"Slack API error");
}
