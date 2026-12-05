import {AppError} from "../../lib/error/error";

export const userErrors = {
    userNotFound: new AppError("User not found",404),
    userAlreadyExists: new AppError("User already exist",409),
    alreadyVerified: new AppError("You already verified",400),
    otpExpired: new AppError("OTP expired, please resend OTP",404),
    invalidOtp: new AppError("wrong OTP , please resend OTP",404),
    invalidPassword:new AppError("invalid password",400),
    userNotVerified: new AppError("User not verified",403),
    noPasswordAccount: new AppError("This account uses Google sign-in, login with Google",400),
    invalidGoogleToken: new AppError("invalid google token",403),
    twoStepAlreadyEnabled: new AppError("Two-step verification already enabled",400),
    accountBanned: (minutesLeft:number) => new AppError(`Account temporarily banned, try again after ${minutesLeft} minute(s)`,403),
    noRefreshToken: new AppError("no refresh token provided",401),
    invalidRefreshToken: new AppError("invalid or expired refresh token, please login again",401),
    sessionRevoked: new AppError("session expired, please login again",401),
};
