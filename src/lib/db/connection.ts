import mongoose from "mongoose";
import {env} from "../config/env";

export const connectDB = async () => {
    try {
        await mongoose.connect(env.db.url);
        console.log("DB connected successfully");
    } catch (error) {
        console.log("DB connection failed", error);
        process.exit(1);
    }
};
