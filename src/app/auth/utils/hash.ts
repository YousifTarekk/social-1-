// import bcrypt from "bcrypt";
import argon2 from "argon2";

// argon2 generates a random salt by itself
export async function hashPassword(password:string) {
    return argon2.hash(password)

}
export async function comparePassword(password:string, hashedPassword:string) {
    return  argon2.verify(hashedPassword, password);
}