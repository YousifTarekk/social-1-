import {HydratedDocument, isValidObjectId, Types} from "mongoose";
import userRepo, {UserRepo} from "../repo/user.repo";
import {IUser} from "../interface/user.interface";
import {ChangePasswordDto, UpdateProfileDto, UpdateSettingsDto} from "../dto/dto";
import {profileErrors} from "../errors";
import {userErrors} from "../../auth/errors";
import {comparePassword, hashPassword} from "../../auth/utils/hash";
import authService, {AuthService} from "../../auth/service/auth.service";

export class UserService {
    private readonly userRepo: UserRepo = userRepo;
    private readonly authService: AuthService = authService;

    private readonly SEARCH_LIMIT = 20;
    private readonly SUGGESTIONS_LIMIT = 10;

    constructor() {
    }

// ---------- helpers ----------
    private getUserOrFail = async (userId: string) => {
        if (!isValidObjectId(userId)) throw profileErrors.invalidUserId;

        const user = await this.userRepo.findById(userId);
        if (!user || user.isDeleted == true) throw userErrors.userNotFound;

        return user;
    }

    private includesId(ids: Types.ObjectId[] | undefined, id: string): boolean {
        return (ids ?? []).some((item) => item.toString() === id);
    }

    // public account / my account / I follow him ==> I can see everything
    private canSeeFullProfile(user: HydratedDocument<IUser>, viewerId: string): boolean {
        return user.isPrivate != true
            || user._id.toString() === viewerId
            || this.includesId(user.followers, viewerId);
    }

// ---------- profile ----------
    getMyProfile = async (userId: string) => {
        const user = await this.getUserOrFail(userId);
        const {followers, following, followRequests, ...profile} = user.toJSON();

        return {
            ...profile,
            followersCount: user.followers?.length ?? 0,
            followingCount: user.following?.length ?? 0,
            followRequestsCount: user.followRequests?.length ?? 0,
        };
    }

    getUserProfile = async (viewerId: string, userId: string) => {
        const user = await this.getUserOrFail(userId);

        // 1. info anyone can see
        const profile = {
            _id: user._id,
            username: user.username,
            bio: user.bio,
            profilePicture: user.profilePicture,
            isPrivate: user.isPrivate,
            followersCount: user.followers?.length ?? 0,
            followingCount: user.following?.length ?? 0,
            isFollowing: this.includesId(user.followers, viewerId),
            isRequested: this.includesId(user.followRequests, viewerId),
        };

        // 2. private account and I don't follow him ==> only the public info
        if (!this.canSeeFullProfile(user, viewerId)) {
            return profile;
        }

        return {
            ...profile,
            gender: user.gender,
            createdAt: (user as unknown as {createdAt: Date}).createdAt,
        };
    }

    updateProfile = async (userId: string, updateProfileDTO: UpdateProfileDto) => {
        await this.getUserOrFail(userId);

        // only these fields can be updated from here (email / password have their own flow)
        const {username, bio, profilePicture, phoneNumber, gender} = updateProfileDTO;
        const newData: Partial<IUser> = {};
        if (username !== undefined) newData.username = username;
        if (bio !== undefined) newData.bio = bio;
        if (profilePicture !== undefined) newData.profilePicture = profilePicture;
        if (phoneNumber !== undefined) newData.phoneNumber = phoneNumber;
        if (gender !== undefined) newData.gender = gender;

        if (Object.keys(newData).length === 0) throw profileErrors.nothingToUpdate;

        await this.userRepo.updateById(userId, newData);
        return await this.getMyProfile(userId);
    }

// ---------- account settings ----------
    updateSettings = async (userId: string, updateSettingsDTO: UpdateSettingsDto) => {
        const user = await this.getUserOrFail(userId);

        if (typeof updateSettingsDTO.isPrivate !== "boolean") throw profileErrors.nothingToUpdate;

        // private ==> public : accept all pending follow requests
        if (user.isPrivate == true && updateSettingsDTO.isPrivate == false) {
            await this.userRepo.acceptAllFollowRequests(userId, user.followRequests ?? []);
        }

        await this.userRepo.updateById(userId, {isPrivate: updateSettingsDTO.isPrivate});
        return await this.getMyProfile(userId);
    }

    changePassword = async (userId: string, changePasswordDTO: ChangePasswordDto) => {
        const {oldPassword, newPassword} = changePasswordDTO;

        const user = await this.getUserOrFail(userId);
        if (!user.password) throw userErrors.noPasswordAccount;

        // 1. check old password
        const match = await comparePassword(oldPassword, user.password);
        if (!match) throw userErrors.invalidPassword;
        if (oldPassword === newPassword) throw profileErrors.samePassword;

        // 2. hash & update
        await this.userRepo.updateById(userId, {password: await hashPassword(newPassword)});

        // 3. logout from all devices
        await this.authService.revokeAllSessions(userId);
    }

// ---------- follow / unfollow ----------
    follow = async (userId: string, targetId: string) => {
        if (userId === targetId) throw profileErrors.cannotFollowYourself;

        const target = await this.getUserOrFail(targetId);

        if (this.includesId(target.followers, userId)) throw profileErrors.alreadyFollowing;

        // private account ==> send a follow request
        if (target.isPrivate == true) {
            if (this.includesId(target.followRequests, userId)) throw profileErrors.requestAlreadySent;

            await this.userRepo.addFollowRequest(targetId, userId);
            return {status: "requested"};
        }

        // public account ==> follow directly
        await this.userRepo.addFollower(targetId, userId);
        return {status: "following"};
    }

    // unfollow, or cancel my follow request
    unfollow = async (userId: string, targetId: string) => {
        const target = await this.getUserOrFail(targetId);

        if (this.includesId(target.followers, userId)) {
            await this.userRepo.removeFollower(targetId, userId);
            return {status: "unfollowed"};
        }

        if (this.includesId(target.followRequests, userId)) {
            await this.userRepo.removeFollowRequest(targetId, userId);
            return {status: "request canceled"};
        }

        throw profileErrors.notFollowing;
    }

    // remove someone who follows me
    removeFollower = async (userId: string, followerId: string) => {
        const user = await this.getUserOrFail(userId);
        if (!this.includesId(user.followers, followerId)) throw profileErrors.notFollowing;

        await this.userRepo.removeFollower(userId, followerId);
    }

    getFollowRequests = async (userId: string) => {
        const user = await this.getUserOrFail(userId);
        return await this.userRepo.findManyByIds(user.followRequests ?? []);
    }

    acceptFollowRequest = async (userId: string, requesterId: string) => {
        const user = await this.getUserOrFail(userId);
        if (!this.includesId(user.followRequests, requesterId)) throw profileErrors.requestNotFound;

        // addFollower also removes the request
        await this.userRepo.addFollower(userId, requesterId);
    }

    rejectFollowRequest = async (userId: string, requesterId: string) => {
        const user = await this.getUserOrFail(userId);
        if (!this.includesId(user.followRequests, requesterId)) throw profileErrors.requestNotFound;

        await this.userRepo.removeFollowRequest(userId, requesterId);
    }

    getFollowers = async (viewerId: string, userId: string) => {
        const user = await this.getUserOrFail(userId);
        if (!this.canSeeFullProfile(user, viewerId)) throw profileErrors.privateAccount;

        return await this.userRepo.findManyByIds(user.followers ?? []);
    }

    getFollowing = async (viewerId: string, userId: string) => {
        const user = await this.getUserOrFail(userId);
        if (!this.canSeeFullProfile(user, viewerId)) throw profileErrors.privateAccount;

        return await this.userRepo.findManyByIds(user.following ?? []);
    }

// ---------- search & suggestions ----------
    search = async (userId: string, search: string, page: number) => {
        if (!search || search.trim().length === 0) throw profileErrors.searchRequired;

        const currentPage = page > 0 ? page : 1;
        const skip = (currentPage - 1) * this.SEARCH_LIMIT;

        return await this.userRepo.searchByUsername(search.trim(), userId, skip, this.SEARCH_LIMIT);
    }

    // 1. friends of friends (people followed by the people I follow) ==> most mutuals first
    // 2. not enough ? ==> fill with the newest users
    getSuggestions = async (userId: string) => {
        const user = await this.getUserOrFail(userId);

        // never suggest: me, people I follow, people I already sent a request to
        const requested = await this.userRepo.findRequestedBy(userId);
        const excluded = new Set<string>([
            userId,
            ...(user.following ?? []).map((id) => id.toString()),
            ...requested.map((item) => item._id.toString()),
        ]);

        // 1. count how many of my followings follow each user
        const myFollowing = await this.userRepo.findManyByIds(user.following ?? [], "following");
        const mutualCount = new Map<string, number>();
        for (const friend of myFollowing) {
            for (const id of friend.following ?? []) {
                const key = id.toString();
                if (excluded.has(key)) continue;
                mutualCount.set(key, (mutualCount.get(key) ?? 0) + 1);
            }
        }

        const topIds = [...mutualCount.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, this.SUGGESTIONS_LIMIT)
            .map(([id]) => id);

        const friendsOfFriends = topIds.length > 0 ? await this.userRepo.findManyByIds(topIds) : [];
        // keep the order (most mutuals first)
        friendsOfFriends.sort((a, b) => topIds.indexOf(a._id.toString()) - topIds.indexOf(b._id.toString()));

        // 2. fill the rest with new users
        let newUsers: HydratedDocument<IUser>[] = [];
        const remaining = this.SUGGESTIONS_LIMIT - friendsOfFriends.length;
        if (remaining > 0) {
            newUsers = await this.userRepo.findNewUsers([...excluded, ...topIds], remaining);
        }

        return [...friendsOfFriends, ...newUsers].map((item) => ({
            ...item.toJSON(),
            mutualFollowers: mutualCount.get(item._id.toString()) ?? 0,
        }));
    }
}

export default new UserService();
