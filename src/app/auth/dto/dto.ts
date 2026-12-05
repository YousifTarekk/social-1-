import {Gender} from "../enum/enum";

export interface RegisterDto{
    email: string,
    password: string,
    userName:string,
    phoneNumber?:number,
    gender:Gender,
}
export interface LoginDto{
    email: string,
    password: string,
}
export interface SendOtpDto{
    email: string,
}
export interface VerifyAccountDto{
    email: string,
    code: string,
}
export interface VerifyLoginOtpDto{
    email: string,
    code: string,
}
export interface ResetPasswordDto{
    email: string,
    code: string,
    newPassword: string,
}
export interface GoogleLoginDto{
    idToken: string,
}
export interface ForgetPasswordDto{
    email: string,
}
