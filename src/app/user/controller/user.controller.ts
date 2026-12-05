import userService, {UserService} from "../service/user.service";
import {Request,Response,NextFunction} from "express";
import {clearCookies} from "../../auth/utils/token";

class UserController{
    private userService:UserService=userService;
    constructor() {
    }

    // ---------- profile ----------
     getMyProfile=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const user=await this.userService.getMyProfile(req.user!.id as string);
            res.status(200).json({"message":"Profile fetched successfully",success:true,data:user});
        }
        catch(err){
            next(err);
        }
     }

     getUserProfile=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const user=await this.userService.getUserProfile(req.user!.id as string, req.params.id as string);
            res.status(200).json({"message":"Profile fetched successfully",success:true,data:user});
        }
        catch(err){
            next(err);
        }
     }

     updateProfile=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const user=await this.userService.updateProfile(req.user!.id as string, req.body);
            res.status(200).json({"message":"Profile updated successfully",success:true,data:user});
        }
        catch(err){
            next(err);
        }
     }

    // ---------- account settings ----------
     updateSettings=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const user=await this.userService.updateSettings(req.user!.id as string, req.body);
            res.status(200).json({"message":"Settings updated successfully",success:true,data:user});
        }
        catch(err){
            next(err);
        }
     }

     changePassword=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            await this.userService.changePassword(req.user!.id as string, req.body);
            clearCookies(res);
            res.status(200).json({"message":"Password changed successfully, please login again",success:true});
        }
        catch(err){
            next(err);
        }
     }

    // ---------- follow ----------
     follow=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const result=await this.userService.follow(req.user!.id as string, req.params.id as string);
            const message=result.status==="requested" ? "Follow request sent" : "Followed successfully";
            res.status(200).json({"message":message,success:true,data:result});
        }
        catch(err){
            next(err);
        }
     }

     unfollow=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const result=await this.userService.unfollow(req.user!.id as string, req.params.id as string);
            res.status(200).json({"message":"Done successfully",success:true,data:result});
        }
        catch(err){
            next(err);
        }
     }

     removeFollower=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            await this.userService.removeFollower(req.user!.id as string, req.params.id as string);
            res.status(200).json({"message":"Follower removed successfully",success:true});
        }
        catch(err){
            next(err);
        }
     }

     getFollowRequests=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const users=await this.userService.getFollowRequests(req.user!.id as string);
            res.status(200).json({"message":"Follow requests fetched successfully",success:true,data:users});
        }
        catch(err){
            next(err);
        }
     }

     acceptFollowRequest=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            await this.userService.acceptFollowRequest(req.user!.id as string, req.params.id as string);
            res.status(200).json({"message":"Follow request accepted",success:true});
        }
        catch(err){
            next(err);
        }
     }

     rejectFollowRequest=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            await this.userService.rejectFollowRequest(req.user!.id as string, req.params.id as string);
            res.status(200).json({"message":"Follow request rejected",success:true});
        }
        catch(err){
            next(err);
        }
     }

     getFollowers=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const users=await this.userService.getFollowers(req.user!.id as string, req.params.id as string);
            res.status(200).json({"message":"Followers fetched successfully",success:true,data:users});
        }
        catch(err){
            next(err);
        }
     }

     getFollowing=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const users=await this.userService.getFollowing(req.user!.id as string, req.params.id as string);
            res.status(200).json({"message":"Following fetched successfully",success:true,data:users});
        }
        catch(err){
            next(err);
        }
     }

    // ---------- search & suggestions ----------
     search=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const search=String(req.query.search ?? "");
            const page=Number(req.query.page ?? 1);
            const users=await this.userService.search(req.user!.id as string, search, page);
            res.status(200).json({"message":"Users fetched successfully",success:true,data:users});
        }
        catch(err){
            next(err);
        }
     }

     getSuggestions=async (req:Request, res:Response, next:NextFunction)=>{
        try {
            const users=await this.userService.getSuggestions(req.user!.id as string);
            res.status(200).json({"message":"Suggestions fetched successfully",success:true,data:users});
        }
        catch(err){
            next(err);
        }
     }

}
export default new UserController();
