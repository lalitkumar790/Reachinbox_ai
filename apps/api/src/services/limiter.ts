import { connection } from "../queue";
import { config } from "../config";
const reserveScript = `
if redis.call('EXISTS',KEYS[2])==1 then return {1,0} end
local current=tonumber(redis.call('GET',KEYS[1]) or '0')
local cap=tonumber(ARGV[1])
if current>=cap then return {0,tonumber(ARGV[2])} end
redis.call('INCR',KEYS[1]); redis.call('EXPIRE',KEYS[1],7200)
redis.call('SET',KEYS[2],'1','EX','7200')
return {1,current+1}
`;
export async function reserveHourly(senderId:string,emailId:string,requestedLimit?:number) {
 const now=Date.now(), hour=Math.floor(now/3600000), key=`quota:${senderId}:${hour}`;
 const reservation=`quota-reservation:${emailId}:${hour}`;
 const cap=Math.max(1,Math.min(config.maxPerHour,requestedLimit||config.maxPerHour));
 const result=await connection.eval(reserveScript,2,key,reservation,String(cap),String((hour+1)*3600000)) as number[];
 return {allowed:Number(result[0])===1,nextAt:Number(result[1])||((hour+1)*3600000)};
}
export async function reserveSpacing(senderId:string) {
 const key=`send-spacing:${senderId}`;
 const result=await connection.set(key,"1","PX",config.minSendIntervalMs,"NX");
 return result==="OK";
}
export async function shouldNotifyRateLimit(senderId:string,hour:number) {
 return (await connection.set(`rate-notified:${senderId}:${hour}`,"1","EX",7200,"NX"))==="OK";
}
