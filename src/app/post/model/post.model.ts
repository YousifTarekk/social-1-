import mongoose, {model, Schema, Types} from "mongoose";

export interface IPost {
    content: string;
    userId: Types.ObjectId;
    commentCount: number;
    reactionCount: number;
    allowComment: boolean;
}
const schema =  new Schema<IPost>({
    content: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 200,
    },
    userId:{
        type: Types.ObjectId,
        ref: 'User',
        required: true,
    },
    commentCount: {
        type: Number,
        default: 0,
    },
    reactionCount: {
        type: Number,
        default: 0,
    }

})
export const Post = model("post", schema);