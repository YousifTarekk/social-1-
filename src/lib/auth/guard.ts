import {AppError} from "../error/error";
import {NextFunction,Response,Request} from "express";
import {verifyAccessToken} from "../../app/auth/utils/token";
import {getCachedTokenVersion, isBlacklisted} from "../../app/auth/utils/session";
import {TokenPayload} from "../types/userPayload.type";

export async function guard(req:Request, _res: Response, next: NextFunction): Promise<void> {
    // cookie first, then "Authorization: Bearer <token>" (postman / mobile)
    const authHeader = req.headers.authorization;
    const token = req.cookies?.access_token
        ?? (authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : undefined);
    if (!token) return next(new AppError("no token provided", 401));

    let payload: TokenPayload;
    try {
        payload = verifyAccessToken(token);
    } catch (error) {
        return next(new AppError("invalid or expired token", 401));
    }

    try {
        // 1. logged out session
        if (payload.jti && await isBlacklisted(payload.jti)) {
            return next(new AppError("session expired, please login again", 401));
        }

        // 2. logged out from all devices / password changed
        const tokenVersion = payload.id ? await getCachedTokenVersion(payload.id) : null;
        if (tokenVersion !== null && tokenVersion !== payload.ver) {
            return next(new AppError("session expired, please login again", 401));
        }

        req.user = payload;
        next();
    } catch (error) {
        next(error);
    }
}
