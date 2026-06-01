import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ProjectList from '../ProjectList';
import api from '../../api/axios';

jest.mock('../../api/axios', () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
    },
}));

const mockedGet = api.get as jest.Mock;

const renderWithClient = (ui: React.ReactNode) => {
    const client = new QueryClient();
    return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
};

describe('ProjectList', () => {
    it('renders projects returned by the API', async () => {
        mockedGet.mockResolvedValueOnce({
            data: [
                {
                    id: '1',
                    title: 'Sample Project',
                    description: 'A cool project',
                    budget: 1000,
                    tags: ['React'],
                    client: { email: 'client@example.com', profile: { firstName: 'Client' } },
                    createdAt: new Date().toISOString(),
                },
            ],
        });

        renderWithClient(<ProjectList />);

        await waitFor(() => {
            expect(screen.getByText('Sample Project')).toBeInTheDocument();
        });
    });
});

