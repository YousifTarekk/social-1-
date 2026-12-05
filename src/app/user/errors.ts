import {AppError} from "../../lib/error/error";

export const profileErrors = {
    invalidUserId: new AppError("invalid user id",400),
    cannotFollowYourself: new AppError("You can't follow yourself",400),
    alreadyFollowing: new AppError("You already follow this user",409),
    requestAlreadySent: new AppError("Follow request already sent",409),
    notFollowing: new AppError("You don't follow this user",400),
    requestNotFound: new AppError("Follow request not found",404),
    privateAccount: new AppError("This account is private, follow it to see more",403),
    samePassword: new AppError("New password must be different from the old one",400),
    nothingToUpdate: new AppError("Nothing to update",400),
    searchRequired: new AppError("search query is required",400),
};
