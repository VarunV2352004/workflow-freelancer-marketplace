import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const MyProposals = () => {
    const { data, isLoading } = useQuery({
        queryKey: ['proposals', 'mine'],
        queryFn: async () => {
            const { data } = await api.get('/proposals/my');
            // Sort: PENDING first, then ACCEPTED/REJECTED by date (newest first)
            return data.sort((a: any, b: any) => {
                if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
                if (a.status !== 'PENDING' && b.status === 'PENDING') return 1;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
        },
    });

    // Fetch negotiations for all proposals
    const { data: allNegotiations } = useQuery({
        queryKey: ['negotiations', 'all'],
        queryFn: async () => {
            if (!data) return {};
            const negotiationsMap: any = {};
            await Promise.all(
                data.map(async (proposal: any) => {
                    try {
                        const { data: negotiations } = await api.get(`/negotiations/proposal/${proposal.id}`);
                        negotiationsMap[proposal.id] = negotiations;
                    } catch {
                        negotiationsMap[proposal.id] = [];
                    }
                })
            );
            return negotiationsMap;
        },
        enabled: !!data && data.length > 0,
    });

    if (isLoading) return <div>Loading proposals...</div>;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Proposals</h1>
                <p className="text-gray-500 dark:text-gray-400">Track the status of your submissions and negotiations.</p>
            </div>
            <div className="grid gap-4">
                {data?.map((proposal: any) => {
                    const negotiations = allNegotiations?.[proposal.id] || [];
                    const pendingNegotiation = negotiations.find((n: any) => n.status === 'PENDING' && n.proposerId !== proposal.freelancerId);
                    const hasNegotiations = negotiations.length > 0;

                    return (
                        <div key={proposal.id} className={`card p-6 ${pendingNegotiation ? 'border-l-4 border-l-orange-500 bg-orange-50 dark:bg-orange-950/20' : ''}`}>
                            <div className="flex justify-between items-start">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <Link
                                            to={`/projects/${proposal.project.id}`}
                                            className="text-lg font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                                        >
                                            {proposal.project.title}
                                        </Link>
                                        <Badge variant={proposal.status === 'PENDING' ? 'default' : proposal.status === 'ACCEPTED' ? 'secondary' : 'destructive'}>
                                            {proposal.status}
                                        </Badge>
                                        {pendingNegotiation && (
                                            <Badge className="bg-orange-500 hover:bg-orange-600 text-white animate-pulse">
                                                New Negotiation!
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                                        Your Bid: <span className="font-semibold">₹{proposal.bidAmount}</span>
                                        {hasNegotiations && (
                                            <span className="ml-3 text-orange-600 dark:text-orange-400">
                                                • {negotiations.length} negotiation{negotiations.length > 1 ? 's' : ''}
                                            </span>
                                        )}
                                    </p>
                                    <p className="text-gray-700 dark:text-gray-300 line-clamp-2">{proposal.coverLetter}</p>
                                </div>
                                <div className="flex flex-col items-end gap-2 ml-4">
                                    <span className="text-sm text-gray-500 dark:text-gray-400">
                                        {new Date(proposal.createdAt).toLocaleDateString()}
                                    </span>
                                    <Link to={`/proposals/${proposal.id}`}>
                                        <Button variant={pendingNegotiation ? "primary" : "outline"} size="sm">
                                            {pendingNegotiation ? 'View Negotiation' : 'View Details'}
                                        </Button>
                                    </Link>
                                </div>
                            </div>
                        </div>
                    );
                })}
                {!data?.length && (
                    <div className="text-center text-gray-500 py-12">No proposals yet.</div>
                )}
            </div>
        </div>
    );
};

export default MyProposals;

