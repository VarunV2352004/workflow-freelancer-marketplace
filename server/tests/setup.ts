// Mock Socket.IO before any imports
jest.mock('socket.io', () => {
    return {
        Server: jest.fn().mockImplementation(() => ({
            on: jest.fn(),
            emit: jest.fn(),
            to: jest.fn().mockReturnThis(),
        })),
    };
});

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-testing-only';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://test:test@localhost:5432/test';

// Increase Jest timeout for integration tests
jest.setTimeout(30000);
