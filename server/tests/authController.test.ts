import { registerUser, loginUser } from '../src/controllers/authController';

jest.mock('../src/config/db', () => ({
    __esModule: true,
    default: {
        user: {
            findUnique: jest.fn(),
            create: jest.fn(),
        },
    },
}));

jest.mock('bcryptjs', () => ({
    hash: jest.fn().mockResolvedValue('hashed'),
    compare: jest.fn().mockResolvedValue(true),
}));

const prisma = require('../src/config/db').default;

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

describe('Auth Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('registers a new user', async () => {
        prisma.user.findUnique.mockResolvedValue(null);
        prisma.user.create.mockResolvedValue({
            id: '1',
            email: 'test@example.com',
            role: 'CLIENT',
            profile: {},
        });

        const req: any = {
            body: {
                email: 'test@example.com',
                password: 'Password123!',
                role: 'CLIENT',
                firstName: 'Test',
                lastName: 'User',
            },
        };
        const res = mockResponse();
        const next = jest.fn();

        await registerUser(req, res, next);

        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                user: expect.objectContaining({ email: 'test@example.com' }),
                token: expect.any(String),
            })
        );
    });

    it('logs in an existing user', async () => {
        prisma.user.findUnique.mockResolvedValue({
            id: 'user-1',
            email: 'test@example.com',
            password: 'hashed',
            role: 'CLIENT',
            profile: {},
        });

        const req: any = {
            body: {
                email: 'test@example.com',
                password: 'Password123!',
            },
        };
        const res = mockResponse();
        const next = jest.fn();

        await loginUser(req, res, next);

        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                user: expect.objectContaining({ email: 'test@example.com' }),
                token: expect.any(String),
            })
        );
    });
});

