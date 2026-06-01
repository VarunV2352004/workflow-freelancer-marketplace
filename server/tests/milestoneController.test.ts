import {
    createMilestone,
    fundMilestone,
} from '../src/controllers/milestoneController';

jest.mock('../src/config/db', () => ({
    __esModule: true,
    default: {
        project: {
            findUnique: jest.fn(),
        },
        milestone: {
            create: jest.fn(),
            findUnique: jest.fn(),
            update: jest.fn(),
        },
    },
}));

jest.mock('../src/services/paymentService', () => ({
    recordTransaction: jest.fn(),
}));

const prisma = require('../src/config/db').default;
const { recordTransaction } = require('../src/services/paymentService');

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

describe('Milestone Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('prevents non-owners from creating milestones', async () => {
        prisma.project.findUnique.mockResolvedValue({ id: 'p1', clientId: 'owner-1' });

        const req: any = {
            user: { id: 'not-owner' },
            body: {
                projectId: 'p1',
                title: 'Milestone',
                description: 'details',
                amount: 1000,
            },
        };
        const res = mockResponse();
        const next = jest.fn();

        await createMilestone(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
    });

    it('funds a milestone and records transaction', async () => {
        prisma.milestone.findUnique.mockResolvedValue({
            id: 'm1',
            status: 'PENDING',
            projectId: 'p1',
            amount: 500,
            project: { clientId: 'owner-1' },
        });
        prisma.milestone.update.mockResolvedValue({
            id: 'm1',
            status: 'FUNDED',
        });

        const req: any = { user: { id: 'owner-1' }, params: { id: 'm1' } };
        const res = mockResponse();
        const next = jest.fn();

        await fundMilestone(req, res, next);

        expect(prisma.milestone.update).toHaveBeenCalled();
        expect(recordTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ milestoneId: 'm1', type: 'ESCROW_FUND' })
        );
    });
});

