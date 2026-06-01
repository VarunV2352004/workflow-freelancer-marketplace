import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    role: z.enum(['CLIENT', 'FREELANCER']),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});

const serializeUser = (user: any) => ({
    id: user.id,
    email: user.email,
    role: user.role,
    profile: user.profile,
});

const generateToken = (id: string, role: string) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET as string, {
        expiresIn: '30d',
    });
};

export const registerUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const payload = registerSchema.parse(req.body);

        const userExists = await prisma.user.findUnique({ where: { email: payload.email } });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists. Please sign in.' });
        }

        const hashedPassword = await bcrypt.hash(payload.password, 10);

        const user = await prisma.user.create({
            data: {
                email: payload.email,
                password: hashedPassword,
                role: payload.role,
                profile: {
                    create: {
                        firstName: payload.firstName,
                        lastName: payload.lastName,
                        skills: [],
                        portfolio: [],
                    },
                },
            },
            include: { profile: true },
        });

        res.status(201).json({
            user: serializeUser(user),
            token: generateToken(user.id, user.role),
        });

        // Send welcome email (don't await to prevent blocking response)
        import('../services/emailService').then(({ sendEmail }) => {
            sendEmail(user.email, 'welcome', { name: payload.firstName });
        }).catch(err => console.error('Failed to send welcome email:', err));
    } catch (error: any) {
        console.error('Registration error:', error);
        if (error instanceof z.ZodError) {
            return res.status(400).json({ message: 'Invalid input data', errors: error.issues });
        }
        res.status(500).json({ message: 'Registration failed: ' + (error.message || 'Unknown error') });
    }
};

export const loginUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const payload = loginSchema.parse(req.body);

        const user = await prisma.user.findUnique({
            where: { email: payload.email },
            include: { profile: true },
        });

        if (!user) {
            return res.status(404).json({ message: 'Email not found. Please sign up.' });
        }

        const isValid = await bcrypt.compare(payload.password, user.password);
        if (!isValid) {
            return res.status(401).json({ message: 'Incorrect password' });
        }

        res.json({
            user: serializeUser(user),
            token: generateToken(user.id, user.role),
        });
    } catch (error: any) {
        console.error('Login error:', error);
        if (error instanceof z.ZodError) {
            return res.status(400).json({ message: 'Invalid input data', errors: error.issues });
        }
        res.status(500).json({ message: 'Login failed: ' + (error.message || 'Unknown error') });
    }
};

export const getCurrentUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            throw new AppError('Unauthenticated', 401);
        }

        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: {
                profile: true,
            },
        });

        if (!user) {
            throw new AppError('User not found', 404);
        }

        res.json({ user: serializeUser(user) });
    } catch (error) {
        next(error);
    }
};
