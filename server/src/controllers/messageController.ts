import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { io } from '../app';
import { AppError } from '../utils/AppError';

const sendMessageSchema = z.object({
    projectId: z.string().uuid(),
    content: z.string().min(1),
    recipientId: z.string().uuid().optional(),
    attachments: z.array(z.string()).default([]),
});

const ensureProjectAccess = async (projectId: string, userId: string) => {
    const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: {
            clientId: true,
            assignedFreelancerId: true,
        },
    });

    if (!project) {
        throw new AppError('Project not found', 404);
    }

    if (
        project.clientId !== userId &&
        project.assignedFreelancerId !== userId &&
        !(await prisma.proposal.findFirst({
            where: { projectId, freelancerId: userId },
        }))
    ) {
        throw new AppError('Not authorized to view this conversation', 403);
    }
};

export const getMessages = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const { projectId } = req.params;

        await ensureProjectAccess(projectId, req.user.id);

        const messages = await prisma.message.findMany({
            where: { projectId },
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        profile: {
                            select: {
                                firstName: true,
                                lastName: true,
                            },
                        },
                    },
                },
                recipient: {
                    select: {
                        id: true,
                        email: true,
                        profile: true,
                    },
                },
            },
            orderBy: { createdAt: 'asc' },
        });
        res.json(messages);
    } catch (error) {
        next(error);
    }
};

export const sendMessage = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const payload = sendMessageSchema.parse(req.body);

        await ensureProjectAccess(payload.projectId, req.user.id);

        const project = await prisma.project.findUnique({
            where: { id: payload.projectId },
            select: { clientId: true, assignedFreelancerId: true }
        });

        if (!project) throw new AppError('Project not found', 404);

        let recipientId = payload.recipientId;

        if (!recipientId) {
            if (req.user.id === project.clientId) {
                // If sender is client, recipient is the assigned freelancer
                if (project.assignedFreelancerId) {
                    recipientId = project.assignedFreelancerId;
                } else {
                    // If no assigned freelancer, try to find who the client is talking to
                    // by looking at the last message sent by a freelancer in this project
                    const lastFreelancerMessage = await prisma.message.findFirst({
                        where: {
                            projectId: payload.projectId,
                            senderId: { not: req.user.id }
                        },
                        orderBy: { createdAt: 'desc' }
                    });

                    if (lastFreelancerMessage) {
                        recipientId = lastFreelancerMessage.senderId;
                    }
                }
            } else if (req.user.id === project.assignedFreelancerId) {
                // If sender is freelancer, recipient is the client
                recipientId = project.clientId;
            } else {
                // Fallback: If user is not assigned freelancer but has a proposal (checked in ensureProjectAccess)
                // Recipient is the Client
                recipientId = project.clientId;
            }
        }

        const message = await prisma.message.create({
            data: {
                projectId: payload.projectId,
                senderId: req.user.id,
                senderRole: req.user.role, // Save the sender's role
                recipientId: recipientId,
                content: payload.content,
                attachments: payload.attachments,
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        profile: true,
                    },
                },
                recipient: {
                    select: {
                        id: true,
                        email: true,
                        profile: true,
                    },
                },
            },
        });

        io.to(payload.projectId).emit('receiveMessage', message);

        // Create Notification
        if (recipientId) {
            await prisma.notification.create({
                data: {
                    userId: recipientId,
                    type: 'MESSAGE',
                    content: `New message received`,
                    link: `/chat/${payload.projectId}`,
                },
            });

            // Emit notification event
            io.emit('notification', { userId: recipientId });
            io.emit('unread:update', { userId: recipientId });
        }

        res.status(201).json(message);
    } catch (error) {
        next(error);
    }
};

export const getUnreadCount = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const count = await prisma.message.count({
            where: {
                isRead: false,
                OR: [
                    { recipientId: req.user.id },
                    {
                        recipientId: null,
                        senderId: { not: req.user.id },
                        project: {
                            OR: [
                                { clientId: req.user.id },
                                { assignedFreelancerId: req.user.id },
                                { proposals: { some: { freelancerId: req.user.id } } }
                            ]
                        }
                    }
                ],
            },
        });

        res.json({ count });
    } catch (error) {
        next(error);
    }
};

export const markAsRead = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const { projectId } = req.params;

        await prisma.message.updateMany({
            where: {
                projectId,
                OR: [
                    { recipientId: req.user.id },
                    {
                        recipientId: null,
                        senderId: { not: req.user.id }
                    }
                ],
                isRead: false,
            },
            data: {
                isRead: true,
            },
        });

        // Emit unread update to the user who read the messages (to sync other tabs/devices)
        io.emit('unread:update', { userId: req.user.id });

        // Emit read receipt to the project room so the sender sees the double ticks
        io.to(projectId).emit('messages:read', { projectId, userId: req.user.id });

        res.json({ success: true });
    } catch (error) {
        next(error);
    }
};
