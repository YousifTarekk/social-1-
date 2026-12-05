import {model, Schema} from "mongoose";
import {Gender, Provider} from "../../auth/enum/enum";
import {IUser} from "../interface/user.interface"


const schema = new Schema<IUser>({
    username: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 20,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        minlength: 3,
    },
    password: {
        type: String,
        required:function(this){
            return this.provider===Provider.LOCAL;

        },
        trim:true,
    },
    provider: {
        type: Number,
        default: Provider.LOCAL,
        enum:Provider,
    },
    gender: {
        type: Number,
        default: Gender.MALE,
        enum:Gender,
    },
    phoneNumber: {
        type: String,
        trim: true,
    },
    bio: {
        type: String,
        trim: true,
        maxlength: 160,
    },
    profilePicture: {
        type: String,
        trim: true,
    },
    isVerified: {
        type: Boolean,
        default: false,
    },
    isDeleted: {
        type: Boolean,
        default: false,
    },
    isPrivate: {
        type: Boolean,
        default: false,
    },
    twoStepVerification: {
        type: Boolean,
        default: false,
    },
    failedLoginAttempts: {
        type: Number,
        default: 0,
    },
    banUntil: {
        type: Date,
    },
    // increase it ==> all old tokens of this user stop working (logout from all devices)
    tokenVersion: {
        type: Number,
        default: 0,
    },
    followers: [{
        type: Schema.Types.ObjectId,
        ref: 'User',
    }],
    following: [{
        type: Schema.Types.ObjectId,
        ref: 'User',
    }],
    // users who asked to follow a private account
    followRequests: [{
        type: Schema.Types.ObjectId,
        ref: 'User',
    }],

},{
    timestamps: true,
    toJSON: {
        // never send these fields in the response
        transform: (_doc, ret: Record<string, unknown>) => {
            delete ret.password;
            delete ret.tokenVersion;
            delete ret.failedLoginAttempts;
            delete ret.banUntil;
            delete ret.__v;
            return ret;
        },
    },
})
export const User=model("User",schema);
