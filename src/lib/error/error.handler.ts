import {AppError} from "./error";
import {NextFunction,Response,Request} from "express";

export function notFoundHandler(req:Request, _res:Response, next:NextFunction) {
    next(new AppError(`route ${req.method} ${req.originalUrl} not found`, 404));
}

export function globalErrorHandler(err:AppError & {code?:number}, req:Request, res:Response, _next:NextFunction) {

    if (err.isOperational) {
        return res.status(err.statusCode).json({
            message: err.message,
            success: false,
        });
    }

    // mongoose errors
    if (err.name === 'ValidationError' || err.name === 'CastError') {
        return res.status(400).json({
            message: err.message,
            success: false,
        });
    }
    if (err.code === 11000) {
        return res.status(409).json({
            message: 'already exist',
            success: false,
        });
    }

    console.log(err);
    return res.status(500).json({
        message: 'Something went wrong',
        success: false,
    });
}
