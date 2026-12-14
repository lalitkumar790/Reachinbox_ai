import { Client } from "@elastic/elasticsearch";
import { config } from "../config";
export const searchClient = new Client({node:config.elasticUrl});
export async function indexEmail(email: {id:string;user_id:string;recipient:string;subject:string;status:string;scheduled_at:string;sent_at?:string|null}) {
 try { await searchClient.index({index:"emails",id:email.id,document:{...email,scheduled_at:email.scheduled_at,sent_at:email.sent_at??null}}); }
 catch(error){ console.error("Elasticsearch indexing failed; PostgreSQL remains source of truth",error); }
}
