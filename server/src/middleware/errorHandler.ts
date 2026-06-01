import { Request, Response } from 'express';

interface AppError extends Error {
    statusCode?: number;
}

export const notFoundHandler = (req: Request, res: Response) => {
    res.status(404).json({
        message: `Route ${req.originalUrl} not found`,
    });
};

export const errorHandler = (err: AppError, _req: Request, res: Response): void => {
    const status = err.statusCode || 500;
    const message = err.message || 'Something went wrong';

    res.status(status).json({
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};

