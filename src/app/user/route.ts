import {Router} from "express";
import userController from "./controller/user.controller";
import {guard} from "../../lib/auth/guard";

export const userRoute = Router();

// every user route needs a logged in user
userRoute.use(guard);

// my profile & account settings
userRoute.get('/me',userController.getMyProfile)
userRoute.patch('/me',userController.updateProfile)
userRoute.patch('/settings',userController.updateSettings)
userRoute.patch('/change-password',userController.changePassword)

// search & suggestions
userRoute.get('/search',userController.search)
userRoute.get('/suggestions',userController.getSuggestions)

// follow requests (for private accounts)
userRoute.get('/follow-requests',userController.getFollowRequests)
userRoute.post('/follow-requests/:id/accept',userController.acceptFollowRequest)
userRoute.delete('/follow-requests/:id',userController.rejectFollowRequest)

// remove someone who follows me
userRoute.delete('/followers/:id',userController.removeFollower)

// other users (keep /:id routes last)
userRoute.get('/:id',userController.getUserProfile)
userRoute.get('/:id/followers',userController.getFollowers)
userRoute.get('/:id/following',userController.getFollowing)
userRoute.post('/:id/follow',userController.follow)
userRoute.delete('/:id/follow',userController.unfollow)
