import {Gender} from "../../auth/enum/enum";

export interface UpdateProfileDto{
    username?: string,
    bio?: string,
    profilePicture?: string,
    phoneNumber?: string,
    gender?: Gender,
}
export interface UpdateSettingsDto{
    isPrivate?: boolean,
}
export interface ChangePasswordDto{
    oldPassword: string,
    newPassword: string,
}
