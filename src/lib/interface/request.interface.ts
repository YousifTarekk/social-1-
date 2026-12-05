import {TokenPayload} from "../types/userPayload.type";
declare module 'express-serve-static-core'{


    interface Request {
        user?:TokenPayload;
    }
}
