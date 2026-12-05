import {Router} from "express";
import authController from "./controller/auth.controller";
import {guard} from "../../lib/auth/guard";

export const authRoute = Router();

// register & verify email
authRoute.post('/register',authController.register)
authRoute.post('/verify-account',authController.verifyAccount)
authRoute.post('/send-otp',authController.sendOTP)

// login & session
authRoute.post('/login',authController.login)
authRoute.post('/login/verify',authController.verifyCodeToLoggin)
authRoute.post('/google',authController.loginWithGoogle)
authRoute.post('/refresh-token',authController.refreshToken)
authRoute.post('/logout',guard,authController.logout)
authRoute.post('/logout-all',guard,authController.logoutAll)

// password reset
authRoute.post('/forget-password',authController.forgetPassword)
authRoute.post('/reset-password',authController.resetPassword)

// 2-step verification
authRoute.post('/2-step/send-otp',guard,authController.sendTwoStepVerificationOtp)
authRoute.post('/2-step/enable',guard,authController.enable2stepVerification)
