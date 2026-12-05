import authService ,{AuthService} from "../service/auth.service";
import {Request,Response,NextFunction} from "express";
import {clearCookies, setCookies} from "../utils/token";

class AuthController{
    private authService:AuthService=authService;
    constructor() {
    }
     register=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const user=await this.authService.register(req.body);
            res.status(201).json({"message":"User registered successfully",success:true,data:user});
        }
        catch(err){
            next(err);
        }
     }

     verifyAccount=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const user=await this.authService.verifyAccount(req.body);
            res.status(200).json({"message":"Account verified successfully",success:true,data:user});
        }
        catch(err){
            next(err);
        }
     }

     sendOTP=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            await this.authService.sendOTP(req.body);
            res.status(200).json({"message":"OTP sent successfully",success:true});
        }
        catch(err){
            next(err);
        }
     }

     login=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const result=await this.authService.login(req.body);

            // 2-step enabled ==> no tokens yet
            if ("twoStepRequired" in result) {
                return res.status(200).json({"message":"OTP sent to your email, verify it to login",success:true,data:result});
            }

            setCookies(res, result.accessToken, result.refreshToken);
            res.status(200).json({"message":"Logged in successfully",success:true,data:result});
        }
        catch(err){
            next(err);
        }
     }

     verifyCodeToLoggin=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const tokens=await this.authService.verifyCodeToLoggin(req.body);
            setCookies(res, tokens.accessToken, tokens.refreshToken);
            res.status(200).json({"message":"Logged in successfully",success:true,data:tokens});
        }
        catch(err){
            next(err);
        }
     }

     refreshToken=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            // cookie first, then body (postman / mobile)
            const refreshToken=req.cookies?.refresh_token ?? req.body?.refreshToken;
            const tokens=await this.authService.refreshToken(refreshToken);
            setCookies(res, tokens.accessToken, tokens.refreshToken);
            res.status(200).json({"message":"Token refreshed successfully",success:true,data:tokens});
        }
        catch(err){
            next(err);
        }
     }

     logout=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            await this.authService.logout(req.user!);
            clearCookies(res);
            res.status(200).json({"message":"Logged out successfully",success:true});
        }
        catch(err){
            next(err);
        }
     }

     logoutAll=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            await this.authService.logoutAll(req.user!.id as string);
            clearCookies(res);
            res.status(200).json({"message":"Logged out from all devices successfully",success:true});
        }
        catch(err){
            next(err);
        }
     }

     forgetPassword=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            await this.authService.forgetPassword(req.body);
            res.status(200).json({"message":"OTP sent to your email",success:true});
        }
        catch(err){
            next(err);
        }
     }

     resetPassword=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            await this.authService.resetPassword(req.body);
            clearCookies(res);
            res.status(200).json({"message":"Password reset successfully, please login again",success:true});
        }
        catch(err){
            next(err);
        }
     }

     sendTwoStepVerificationOtp=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            await this.authService.sendTwoStepVerificationOtp(req.user!.id as string);
            res.status(200).json({"message":"OTP sent to your email",success:true});
        }
        catch(err){
            next(err);
        }
     }

     enable2stepVerification=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const user=await this.authService.enable2stepVerification(req.user!.id as string, req.body.code);
            res.status(200).json({"message":"Two-step verification enabled successfully",success:true,data:user});
        }
        catch(err){
            next(err);
        }
     }

     loginWithGoogle=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const tokens=await this.authService.loginWithGoogle(req.body);
            setCookies(res, tokens.accessToken, tokens.refreshToken);
            res.status(200).json({"message":"Logged in successfully",success:true,data:tokens});
        }
        catch(err){
            next(err);
        }
     }

}
export default new AuthController();
