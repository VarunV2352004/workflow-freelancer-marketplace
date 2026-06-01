import { NextFunction, Response, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';

const buildError = (message: string, statusCode = 401) => {
    const err = new Error(message) as Error & { statusCode?: number };
    err.statusCode = statusCode;
    return err;
};

export const protect: RequestHandler = (req, _res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(buildError('Not authorized, no token provided'));
    }

    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as Express.UserPayload;
        req.user = decoded;
        return next();
    } catch (_error) {
        return next(buildError('Not authorized, token invalid'));
    }
};

export const authorize =
    (...roles: Role[]) =>
    (req: Express.Request, _res: Response, next: NextFunction) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return next(buildError('User role is not authorized to access this route', 403));
        }
        return next();
    };
