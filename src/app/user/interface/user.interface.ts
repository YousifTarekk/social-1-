import {Gender, Provider} from "../../auth/enum/enum";
import {Types} from "mongoose";

export interface  IUser{
    username: string,
    email: string,
    // optional: google users have no password (schema requires it only for LOCAL)
    password?: string,
    provider: Provider,
    // optional: schema has a default (MALE)
    gender?: Gender,
    phoneNumber?: string,
    bio?: string,
    profilePicture?: string,
    isVerified?: boolean,
    isDeleted?: boolean,
    isPrivate?: boolean,
    twoStepVerification?: boolean,
    failedLoginAttempts?: number,
    banUntil?: Date,
    tokenVersion?: number,
    followers?: Types.ObjectId[],
    following?: Types.ObjectId[],
    followRequests?: Types.ObjectId[],


}
