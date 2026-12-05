import {
    ForgetPasswordDto,
    GoogleLoginDto,
    LoginDto,
    RegisterDto,
    ResetPasswordDto,
    SendOtpDto,
    VerifyAccountDto,
    VerifyLoginOtpDto,
} from "../dto/dto";
import {randomUUID} from "node:crypto";
import {HydratedDocument} from "mongoose";
import userRepo, {UserRepo} from "../../user/repo/user.repo";
import {IUser} from "../../user/interface/user.interface";
import { Provider } from "../enum/enum";
import {userErrors} from "../errors";
import {comparePassword, hashPassword} from "../utils/hash";
import {cacheProvider} from "../../../lib/cache/init";
import {toMs, toSeconds} from "../../../pkg/utils/time";
import {MailProvider} from "../../../pkg/email/mail.interface";
import {nodeMailerProvider} from "../../../lib/email/init";
import {generateOTP} from "../../../lib/utils/otp";
import {verifyGoogleToken} from "../../../lib/utils/google-auth";
import {generateRefreshToken, generateToken, verifyRefreshToken} from "../utils/token";
import {
    blacklistAccessToken,
    cacheTokenVersion,
    deleteSession,
    isSessionActive,
    storeSession,
} from "../utils/session";
import {TokenPayload} from "../../../lib/types/userPayload.type";

export class AuthService {
    // OTP purposes: each one has its own key in the cache
    private sendOtpKey = 'otp';                           // verify account / resend otp
    private resetPasswordKey = 'reset-password';          // forget / reset password
    private twoStepVerifcation = "2-step-verifcation";    // enable 2-step verification
    private loginTwoStepKey = "login-2step";              // finish a 2-step login

    private readonly MAX_LOGIN_ATTEMPTS = 5;
    private readonly BAN_MINUTES = 5;

    private readonly userRepo: UserRepo = userRepo;
    private readonly mailProvider: MailProvider;


    constructor() {
        this.mailProvider = nodeMailerProvider;
    }

// key = purpose + user id (e.g. "otp:665f1c..."), so each purpose has its own OTP
// and an OTP from send-otp can't be used to finish a 2-step login
    private otpKey(userId: string, purpose: string = "otp"): string {
        return `${purpose}:${userId}`;
    }

    async storeOtp(userId: string, code: string | number, minutes: number, purpose: string) {
        await cacheProvider.set(this.otpKey(userId, purpose), String(code), toSeconds(minutes, "minutes"));
    }

    async checkOtp(userId: string, code: string, purpose: string) {
        const storedCode = await cacheProvider.get(this.otpKey(userId, purpose));

        if (!storedCode) throw userErrors.otpExpired;
        if (String(storedCode) !== String(code)) throw userErrors.invalidOtp;
    }

    async clearOtp(userId: string, purpose: string) {
        await cacheProvider.del(this.otpKey(userId, purpose));
    }

// ---------- Sessions ----------
    // every login = new session (jti), access & refresh token of the same session share the same jti
    private createSession = async (user: HydratedDocument<IUser>) => {
        const userId = user._id.toString();
        const jti = randomUUID();
        const ver = user.tokenVersion ?? 0;

        const accessToken = generateToken({id: userId, email: user.email, jti, ver});
        const refreshToken = generateRefreshToken({id: userId, jti, ver});

        await storeSession(userId, jti);

        return {accessToken, refreshToken};
    }

    // logout from all devices: every token with the old tokenVersion stops working
    revokeAllSessions = async (userId: string) => {
        const newVersion = await this.userRepo.incrementTokenVersion(userId);
        await cacheTokenVersion(userId, newVersion);
    }

// ---------- Services ----------
    register = async (registerDTO: RegisterDto) => {
        const userExist = await this.userRepo.findByEmail(registerDTO.email);

        if (userExist) {
            throw userErrors.userAlreadyExists;
        }

        const createdUser = await this.userRepo.createUser({
            username: registerDTO.userName,
            email: registerDTO.email,
            password: await hashPassword(registerDTO.password),
            gender: registerDTO.gender,
            provider: Provider.LOCAL,
            phoneNumber: registerDTO.phoneNumber?.toString(),
        });

        const otp = generateOTP();
        await this.storeOtp(createdUser._id.toString(), otp, 5, this.sendOtpKey);

        await this.mailProvider.send(
            registerDTO.email,
            "verification email",
            `<h1>Your verification code is ${otp}</h1>`
        );

        return createdUser;
    }

    verifyAccount = async (verifyAccountDTO: VerifyAccountDto) => {
        const {email, code} = verifyAccountDTO;

        const user = await this.userRepo.findByEmail(email);
        if (!user) throw userErrors.userNotFound;
        if (user.isVerified == true) throw userErrors.alreadyVerified;

        // same key register() used when it stored the OTP: purpose + user id
        const userId = user._id.toString();
        await this.checkOtp(userId, code, this.sendOtpKey);
        await this.clearOtp(userId, this.sendOtpKey);

        return await this.userRepo.update(
            {email: user.email},
            {isVerified: true},
            {returnDocument: "after"},
        );
    }

    // resend the verification code
    sendOTP = async (sendOtpDTO: SendOtpDto) => {
        const user = await this.userRepo.findByEmail(sendOtpDTO.email);
        if (!user) throw userErrors.userNotFound;
        if (user.isVerified == true) throw userErrors.alreadyVerified;

        const otp = generateOTP();
        // overwrites any previous OTP with the same key
        await this.storeOtp(user._id.toString(), otp, 5, this.sendOtpKey);

        await this.mailProvider.send(
            user.email,
            "verification email",
            `<h1>Your new verification code is ${otp}</h1>`
        );
    }

    login = async (loginDto: LoginDto) => {
        const user = await this.userRepo.findByEmail(loginDto.email);

        if (!user) throw userErrors.userNotFound;
        if (user.isVerified == false) throw userErrors.userNotVerified;
        // google accounts have no password
        if (!user.password) throw userErrors.noPasswordAccount;

        // 1. check if the account is banned
        if (user.banUntil && user.banUntil.getTime() > Date.now()) {
            const minutesLeft = Math.ceil((user.banUntil.getTime() - Date.now()) / toMs(1, "minutes"));
            throw userErrors.accountBanned(minutesLeft);
        }

        const match = await comparePassword(loginDto.password, user.password);

        // 2. wrong password ==> count the attempt, ban after 5 consecutive fails
        if (!match) {
            const attempts = (user.failedLoginAttempts || 0) + 1;

            if (attempts >= this.MAX_LOGIN_ATTEMPTS) {
                await this.userRepo.update(
                    {email: user.email},
                    {
                        failedLoginAttempts: 0,
                        banUntil: new Date(Date.now() + toMs(this.BAN_MINUTES, "minutes")),
                    },
                );
                throw userErrors.accountBanned(this.BAN_MINUTES);
            }

            await this.userRepo.update({email: user.email}, {failedLoginAttempts: attempts});
            throw userErrors.invalidPassword;
        }

        // 3. correct password ==> reset attempts (undefined ==> mongoose removes banUntil)
        if ((user.failedLoginAttempts || 0) > 0 || user.banUntil) {
            await this.userRepo.update(
                {email: user.email},
                {failedLoginAttempts: 0, banUntil: undefined},
            );
        }

        // 4. 2-step enabled ==> send OTP, the tokens come from verifyCodeToLoggin()
        if (user.twoStepVerification == true) {
            const otp = generateOTP();
            await this.storeOtp(user._id.toString(), otp, 3, this.loginTwoStepKey);

            await this.mailProvider.send(
                user.email,
                "two step verification",
                `<h3>your new otp to login is ${otp}</h3>`
            );
            return {twoStepRequired: true};
        }

        // 5. create a new session ==> access token + refresh token
        return await this.createSession(user);
    }

// step 2 of a 2-step login: user sends the OTP from login() ==> get the tokens
    verifyCodeToLoggin = async (verifyLoginOtpDTO: VerifyLoginOtpDto) => {
        const {email, code} = verifyLoginOtpDTO;

        const user = await this.userRepo.findByEmail(email);
        if (!user) throw userErrors.userNotFound;

        await this.checkOtp(user._id.toString(), code, this.loginTwoStepKey);
        await this.clearOtp(user._id.toString(), this.loginTwoStepKey);

        return await this.createSession(user);
    }

    // refresh token rotation: old refresh token is deleted, a new pair is created
    refreshToken = async (refreshToken: string | undefined) => {
        if (!refreshToken) throw userErrors.noRefreshToken;

        // 1. check the token itself
        let payload: TokenPayload;
        try {
            payload = verifyRefreshToken(refreshToken);
        } catch (error) {
            throw userErrors.invalidRefreshToken;
        }
        if (!payload.id || !payload.jti) throw userErrors.invalidRefreshToken;

        // 2. session logged out / already used
        const active = await isSessionActive(payload.id, payload.jti);
        if (!active) throw userErrors.sessionRevoked;

        // 3. logged out from all devices / password changed
        const user = await this.userRepo.findById(payload.id);
        if (!user) throw userErrors.userNotFound;
        if ((user.tokenVersion ?? 0) !== payload.ver) throw userErrors.sessionRevoked;

        // 4. delete the old session and create a new one
        await deleteSession(payload.id, payload.jti);
        return await this.createSession(user);
    }

    // logout from the current device
    logout = async (tokenPayload: TokenPayload) => {
        if (!tokenPayload.id || !tokenPayload.jti) return;

        // 1. refresh token of this session can't be used anymore
        await deleteSession(tokenPayload.id, tokenPayload.jti);

        // 2. access token of this session can't be used anymore (until it expires)
        if (tokenPayload.exp) {
            await blacklistAccessToken(tokenPayload.jti, tokenPayload.exp);
        }
    }

    // logout from all devices
    logoutAll = async (userId: string) => {
        await this.revokeAllSessions(userId);
    }

// step 1: user forgot his password ==> send OTP
    forgetPassword = async (forgetPasswordDTO: ForgetPasswordDto) => {
        const user = await this.userRepo.findByEmail(forgetPasswordDTO.email);
        if (!user) throw userErrors.userNotFound;
        if (!user.password) throw userErrors.noPasswordAccount;

        const otp = generateOTP();
        await this.storeOtp(user._id.toString(), otp, 5, this.resetPasswordKey);

        await this.mailProvider.send(
            user.email,
            "reset password",
            `<h3>your otp to reset your password is ${otp}</h3>`
        );
    }

// step 2: user sends the OTP + new password
    resetPassword = async (resetPasswordDTO: ResetPasswordDto) => {
        const {email, code, newPassword} = resetPasswordDTO;

        const user = await this.userRepo.findByEmail(email);
        if (!user) throw userErrors.userNotFound;

        // 1. verify otp code (sent by forgetPassword)
        const userId = user._id.toString();
        await this.checkOtp(userId, code, this.resetPasswordKey);

        // 2. hash password & 3. update password
        await this.userRepo.update(
            {email: user.email},
            {password: await hashPassword(newPassword)},
        );

        // 4. delete otp
        await this.clearOtp(userId, this.resetPasswordKey);

        // 5. logout from all devices
        await this.revokeAllSessions(userId);
    }

// step 1: logged in user asks to enable 2-step verification ==> send OTP
    sendTwoStepVerificationOtp = async (userId: string) => {
        const user = await this.userRepo.findById(userId);
        if (!user) throw userErrors.userNotFound;
        if (user.twoStepVerification == true) throw userErrors.twoStepAlreadyEnabled;

        const otp = generateOTP();
        await this.storeOtp(user._id.toString(), otp, 5, this.twoStepVerifcation);

        await this.mailProvider.send(
            user.email,
            "enable two step verification",
            `<h3>your otp to enable two step verification is ${otp}</h3>`
        );
    }

// step 2: user sends the OTP ==> enable 2-step verification
    enable2stepVerification = async (userId: string, code: string) => {
        const user = await this.userRepo.findById(userId);
        if (!user) throw userErrors.userNotFound;
        if (user.twoStepVerification == true) throw userErrors.twoStepAlreadyEnabled;

        await this.checkOtp(user._id.toString(), code, this.twoStepVerifcation);
        await this.clearOtp(user._id.toString(), this.twoStepVerifcation);

        return await this.userRepo.update(
            {email: user.email},
            {twoStepVerification: true},
            {returnDocument: "after"},
        );
    }

    loginWithGoogle = async (googleLoginDTO: GoogleLoginDto) => {
        // 1. verify id token
        const payload = await verifyGoogleToken(googleLoginDTO.idToken);
        if (!payload?.email || !payload.email_verified) throw userErrors.invalidGoogleToken;

        // 2. check user exist
        const user = await this.userRepo.findByEmail(payload.email);

        // 3. if user exists ==> create session
        if (user) {
            // google already verified the email
            if (user.isVerified == false) {
                await this.userRepo.update({email: user.email}, {isVerified: true});
            }
            return await this.createSession(user);
        }

        // 4. if not exist ==> create user & create session
        const createdUser = await this.userRepo.createUser({
            // schema allows 3..20 chars for username
            username: (payload.name ?? payload.email.split("@")[0]).slice(0, 20),
            email: payload.email,
            profilePicture: payload.picture,
            provider: Provider.GOOGLE,
            isVerified: true,
        });

        return await this.createSession(createdUser);
    }
}

export default new AuthService();
