import {JwtPayload} from "jsonwebtoken";
import {IUser} from "../../app/user/interface/user.interface";

// id ==> user id , jti ==> session id , ver ==> user tokenVersion when the token was created
export type TokenPayload = JwtPayload & Partial<IUser> & {
    id?: string,
    ver?: number,
};
