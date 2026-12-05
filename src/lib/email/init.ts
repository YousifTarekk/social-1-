import {MailjetProvider} from "../../pkg/email/mailjet";
import {env} from "../config/env";
import {NodeMailerProvider} from "../../pkg/email/nodeMailer";

// mailjet is optional: only created when its keys exist in .env (the app uses nodemailer)
export const mailjetProvider=env.mailjet.apiKey ? new MailjetProvider({
    apiKey:env.mailjet.apiKey,
    apiSecret:env.mailjet.apiSecret,
    fromEmail:env.mailjet.fromEmail,
    fromName:env.mailjet.fromName
}) : null;
export const nodeMailerProvider=new NodeMailerProvider(env.nodemailer)