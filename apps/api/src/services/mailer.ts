import nodemailer from "nodemailer";
import { config } from "../config";
let transporter: nodemailer.Transporter | undefined;
export async function sendMail(to:string,subject:string,body:string){
 if(!config.smtpUser||!config.smtpPass) throw new Error("Configure Ethereal SMTP credentials in .env");
 transporter ??= nodemailer.createTransport({host:config.smtpHost,port:config.smtpPort,secure:config.smtpPort===465,auth:{user:config.smtpUser,pass:config.smtpPass}});
 const info=await transporter.sendMail({from:config.smtpUser,to,subject,text:body});
 return {messageId:info.messageId,previewUrl:nodemailer.getTestMessageUrl(info)};
}
