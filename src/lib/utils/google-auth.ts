import {AppError} from "../error/error";
import {OAuth2Client} from "google-auth-library";
import {env} from "../config/env";

const client =new OAuth2Client()

export async function verifyGoogleToken(idToken:string) {
    try {

        const ticket=await client.verifyIdToken({
            idToken:idToken,
            audience:env.google.webClientID
        })
        return ticket.getPayload();

    }catch (error) {
        throw new AppError('invalid google token',403)
    }
}