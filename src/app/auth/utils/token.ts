import {toMs, toSeconds} from "../../../pkg/utils/time";
import jwt from "jsonwebtoken";
import {Response} from "express";
import {env} from "../../../lib/config/env";
import {TokenPayload} from "../../../lib/types/userPayload.type";

export const ACCESS_TOKEN_HOURS = 1;
export const REFRESH_TOKEN_DAYS = 7;
const REFRESH_TOKEN_PATH = "/api/auth/refresh-token";

// expiresIn in jsonwebtoken is in SECONDS (not ms), so we use toSeconds
export function generateToken(payload: TokenPayload): string {
    return jwt.sign(payload, env.jwt.secret, {
        expiresIn: toSeconds(ACCESS_TOKEN_HOURS, "hours"),
    });
}

export function generateRefreshToken(payload: TokenPayload): string {
    return jwt.sign(payload, env.jwt.refreshSecret, {
        expiresIn: toSeconds(REFRESH_TOKEN_DAYS, "days"),
    });
}

export function verifyAccessToken(token: string): TokenPayload {
    return jwt.verify(token, env.jwt.secret) as TokenPayload;
}

export function verifyRefreshToken(token: string): TokenPayload {
    return jwt.verify(token, env.jwt.refreshSecret) as TokenPayload;
}

// cookie maxAge is in MILLISECONDS (unlike jwt expiresIn), so we use toMs here
export function setCookies(res: Response, accessToken: string, refreshToken: string): void {
    res.cookie("access_token", accessToken, {
        httpOnly: true,
        maxAge: toMs(ACCESS_TOKEN_HOURS, "hours"),
    });
    res.cookie("refresh_token", refreshToken, {
        httpOnly: true,
        maxAge: toMs(REFRESH_TOKEN_DAYS, "days"),
        path: REFRESH_TOKEN_PATH,
    });
}

export function clearCookies(res: Response): void {
    res.clearCookie("access_token");
    res.clearCookie("refresh_token", {path: REFRESH_TOKEN_PATH});
}
