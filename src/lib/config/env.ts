import {z} from 'zod'
import {config} from "dotenv";
config();
const schema=z.object({
    PORT: z.string().default('3000'),
    DB_URL: z.string(),
    JWT_SECRET: z.string(),
    JWT_REFRESH_SECRET: z.string(),
    MAIL_HOST: z.string().default('smtp.gmail.com'),
    MAIL_PORT: z.string().default('587'),
    MAIL_USER: z.string().trim().toLowerCase(),
    MAIL_PASSWORD: z.string(),
    GOOGLE_WEB_OAUTH_CLIENT_ID: z.string(),
    REDIS_PORT: z.string().default('6379'),
    REDIS_HOST: z.string(),
    REDIS_PASSWORD: z.string(),
    MAILJET_API_KEY: z.string().default(''),
    MAILJET_API_SECRET: z.string().default(''),
    MAILJET_FROM_EMAIL: z.string().default(''),
    MAILJET_FROM_NAME: z.string().default(''),
})

const parsed=schema.parse(process.env)

export const env={
    port:Number(parsed.PORT),
    db:{
        url:parsed.DB_URL,
    },
    google:{
        webClientID:parsed.GOOGLE_WEB_OAUTH_CLIENT_ID,
    },
    redis:{
        host:parsed.REDIS_HOST,
        port:Number(parsed.REDIS_PORT),
        password:parsed.REDIS_PASSWORD,
    },
    nodemailer:{
        host:parsed.MAIL_HOST,
        port:Number(parsed.MAIL_PORT),
        user:parsed.MAIL_USER,
        pass: parsed.MAIL_PASSWORD,
        fromEmail:parsed.MAIL_USER,
    },
    mailjet:{
        apiKey: parsed.MAILJET_API_KEY,
        apiSecret: parsed.MAILJET_API_SECRET,
        fromEmail: parsed.MAILJET_FROM_EMAIL,
        fromName: parsed.MAILJET_FROM_NAME,
    },
    jwt:{
        secret:parsed.JWT_SECRET,
        refreshSecret:parsed.JWT_REFRESH_SECRET,
    }
}
