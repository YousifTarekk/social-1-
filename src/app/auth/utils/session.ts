import {cacheProvider} from "../../../lib/cache/init";
import {toSeconds} from "../../../pkg/utils/time";
import {ACCESS_TOKEN_HOURS, REFRESH_TOKEN_DAYS} from "./token";

// session:<userId>:<jti> ==> exists while the refresh token of this session is still valid
const sessionKey = (userId: string, jti: string) => `session:${userId}:${jti}`;
// blacklist:<jti> ==> access token of a logged out session (until it expires)
const blacklistKey = (jti: string) => `blacklist:${jti}`;
// token-version:<userId> ==> latest tokenVersion, so the guard doesn't hit the DB every request
const tokenVersionKey = (userId: string) => `token-version:${userId}`;

export async function storeSession(userId: string, jti: string) {
    await cacheProvider.set(sessionKey(userId, jti), "1", toSeconds(REFRESH_TOKEN_DAYS, "days"));
}

export async function isSessionActive(userId: string, jti: string): Promise<boolean> {
    return (await cacheProvider.get(sessionKey(userId, jti))) !== null;
}

export async function deleteSession(userId: string, jti: string) {
    await cacheProvider.del(sessionKey(userId, jti));
}

// exp ==> access token expire time (seconds)
export async function blacklistAccessToken(jti: string, exp: number) {
    const secondsLeft = exp - Math.floor(Date.now() / 1000);
    if (secondsLeft > 0) {
        await cacheProvider.set(blacklistKey(jti), "1", secondsLeft);
    }
}

export async function isBlacklisted(jti: string): Promise<boolean> {
    return (await cacheProvider.get(blacklistKey(jti))) !== null;
}

// kept only as long as an access token lives, after that every old access token is expired anyway
export async function cacheTokenVersion(userId: string, version: number) {
    await cacheProvider.set(tokenVersionKey(userId), String(version), toSeconds(ACCESS_TOKEN_HOURS, "hours"));
}

export async function getCachedTokenVersion(userId: string): Promise<number | null> {
    const version = await cacheProvider.get(tokenVersionKey(userId));
    return version === null ? null : Number(version);
}
