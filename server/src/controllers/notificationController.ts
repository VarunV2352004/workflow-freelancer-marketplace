import { Request, Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';

export const getNotifications = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            throw new AppError('Unauthorized', 401);
        }

        const notifications = await prisma.notification.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: 'desc' },
            take: 50, // Limit to last 50 notifications
        });

        res.json(notifications);
    } catch (error) {
        next(error);
    }
};

export const getUnreadCount = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            throw new AppError('Unauthorized', 401);
        }

        const count = await prisma.notification.count({
            where: { userId: req.user.id, isRead: false },
        });

        res.json({ count });
    } catch (error) {
        next(error);
    }
};

export const markAsRead = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            throw new AppError('Unauthorized', 401);
        }

        const { id } = req.params;

        if (id === 'all') {
            await prisma.notification.updateMany({
                where: { userId: req.user.id, isRead: false },
                data: { isRead: true },
            });
        } else {
            await prisma.notification.update({
                where: { id, userId: req.user.id },
                data: { isRead: true },
            });
        }

        res.json({ message: 'Marked as read' });
    } catch (error) {
        next(error);
    }
};
