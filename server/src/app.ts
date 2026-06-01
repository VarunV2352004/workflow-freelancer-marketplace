
import path from 'path';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';

import authRoutes from './routes/authRoutes';
import projectRoutes from './routes/projectRoutes';
import proposalRoutes from './routes/proposalRoutes';
import messageRoutes from './routes/messageRoutes';
import paymentRoutes from './routes/paymentRoutes';
import profileRoutes from './routes/profileRoutes';
import milestoneRoutes from './routes/milestoneRoutes';
import adminRoutes from './routes/adminRoutes';
import uploadRoutes from './routes/uploadRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import disputeRoutes from './routes/disputeRoutes';
import notificationRoutes from './routes/notificationRoutes';
import searchRoutes from './routes/searchRoutes';
import savedProjectRoutes from './routes/savedProjectRoutes';
import reviewRoutes from './routes/reviewRoutes';
import fileRoutes from './routes/fileRoutes';
import negotiationRoutes from './routes/negotiationRoutes';
import recommendationRoutes from './routes/recommendationRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const httpServer = http.createServer(app);

const envOrigins = (process.env.CLIENT_URL || '').split(',').map((origin) => origin.trim()).filter(Boolean);
const defaultOrigins = ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:3001'];
const allowedOrigins = [...new Set([...envOrigins, ...defaultOrigins])];

app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
    })
);

const limiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    limit: 200, // Increased from 120 to handle socket reconnections and rapid requests
}) as unknown as express.RequestHandler;
app.use(limiter);

app.use(helmet());
app.use(
    express.json({
        limit: '10mb',
    })
);
app.use(
    express.urlencoded({
        extended: true,
        limit: '10mb',
    })
);
app.use(cookieParser());
const compressionMiddleware = compression() as unknown as express.RequestHandler;
app.use(compressionMiddleware);
app.use(morgan('dev'));

const uploadsDir = path.join(__dirname, '..', 'uploads');
app.use('/uploads', express.static(uploadsDir));

// Socket.IO
const io = new Server(httpServer, {
    cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        credentials: true,
    },
});

io.on('connection', (socket) => {
    socket.on('joinProject', (projectId) => {
        if (projectId) {
            socket.join(projectId);
        }
    });

    socket.on('leaveProject', (projectId) => {
        if (projectId) {
            socket.leave(projectId);
        }
    });

    socket.on('typing', ({ projectId, user }) => {
        socket.to(projectId).emit('userTyping', user);
    });

    socket.on('stopTyping', ({ projectId, user }) => {
        socket.to(projectId).emit('userStoppedTyping', user);
    });
});

const swaggerPath = path.join(__dirname, '..', 'docs', 'openapi.yaml');
const swaggerDocument = YAML.load(swaggerPath);

app.use(
    '/api-docs',
    swaggerUi.serve as unknown as express.RequestHandler,
    swaggerUi.setup(swaggerDocument) as unknown as express.RequestHandler
);

app.get('/healthz', (_req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/proposals', proposalRoutes);
app.use('/api/milestones', milestoneRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/disputes', disputeRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/saved-projects', savedProjectRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/negotiations', negotiationRoutes);
app.use('/api/recommendations', recommendationRoutes);

// Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

export { app, httpServer, io };
