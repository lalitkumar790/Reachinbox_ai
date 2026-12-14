import { connection } from "../queue";
import { config } from "../config";
const reserveScript = `
local current=tonumber(redis.call('GET',KEYS[1]) or '0')
local cap=tonumber(ARGV[1])
if current>=cap then return {0,tonumber(ARGV[2])} end
redis.call('INCR',KEYS[1]); redis.call('EXPIRE',KEYS[1],7200)
return {1,current+1}
`;
export async function reserveHourly(senderId:string) {
 const now=Date.now(), hour=Math.floor(now/3600000), key=`quota:${senderId}:${hour}`;
 const result=await connection.eval(reserveScript,1,key,String(config.maxPerHour),String((hour+1)*3600000)) as number[];
 return {allowed:Number(result[0])===1,nextAt:Number(result[1])};
}
export async function reserveSpacing(senderId:string) {
 const key=`send-spacing:${senderId}`;
 const result=await connection.set(key,"1","PX",config.minSendIntervalMs,"NX");
 return result==="OK";
}
