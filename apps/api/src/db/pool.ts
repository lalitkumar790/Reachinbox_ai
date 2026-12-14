import { Pool } from "pg";
import { config } from "../config";
export const db = new Pool({connectionString:config.databaseUrl, max:20, ssl:process.env.NODE_ENV==="production"?{rejectUnauthorized:false}:undefined});
