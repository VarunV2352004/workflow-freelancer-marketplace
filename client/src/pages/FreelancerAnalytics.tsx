import { useQuery } from '@tanstack/react-query';
import { DollarSign, Briefcase, CheckCircle, Star } from 'lucide-react';
import api from '../api/axios';

const FreelancerAnalytics = () => {
    const { data: stats, isLoading } = useQuery({
        queryKey: ['freelancer-analytics'],
        queryFn: async () => {
            const { data } = await api.get('/analytics/freelancer');
            return data;
        },
    });

    if (isLoading) {
        return <div className="p-8 text-center text-muted-foreground">Loading analytics...</div>;
    }

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <h1 className="text-3xl font-bold text-foreground">Freelancer Analytics</h1>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="card p-6">
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-sm text-muted-foreground">Total Earnings</p>
                        <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <p className="text-3xl font-bold text-foreground">
                        ₹{stats?.totalEarnings?.toFixed(2) || '0.00'}
                    </p>
                </div>

                <div className="card p-6">
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-sm text-muted-foreground">Active Projects</p>
                        <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <p className="text-3xl font-bold text-foreground">
                        {stats?.activeProjectsCount || 0}
                    </p>
                </div>

                <div className="card p-6">
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-sm text-muted-foreground">Completed Projects</p>
                        <CheckCircle className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <p className="text-3xl font-bold text-foreground">
                        {stats?.completedProjectsCount || 0}
                    </p>
                </div>

                <div className="card p-6">
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-sm text-muted-foreground">Average Rating</p>
                        <Star className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                    </div>
                    <p className="text-3xl font-bold text-foreground">
                        {stats?.averageRating?.toFixed(1) || '0.0'}
                    </p>
                </div>
            </div>

            {/* Recent Proposals */}
            <div className="card p-6">
                <h2 className="text-xl font-semibold text-foreground mb-4">Recent Proposals</h2>
                {stats?.recentProposals && stats.recentProposals.length > 0 ? (
                    <div className="space-y-4">
                        {stats.recentProposals.map((proposal: any) => (
                            <div key={proposal.id} className="flex items-center justify-between p-4 bg-muted rounded-lg">
                                <div>
                                    <p className="font-medium text-foreground">{proposal.project?.title}</p>
                                    <p className="text-sm text-muted-foreground">
                                        Bid: ₹{proposal.bidAmount} • {proposal.status}
                                    </p>
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    {new Date(proposal.createdAt).toLocaleDateString()}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-muted-foreground text-center py-8">No proposals yet</p>
                )}
            </div>
        </div>
    );
};

export default FreelancerAnalytics;
