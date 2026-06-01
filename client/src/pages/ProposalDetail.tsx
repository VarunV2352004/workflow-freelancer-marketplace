import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import axios from '../api/axios';
import { useAuthStore } from '../store/authStore';
import NegotiationCard from '../components/NegotiationCard';
import { BackButton } from '../components/BackButton';

export default function ProposalDetail() {
    const { id } = useParams<{ id: string }>();
    const { user } = useAuthStore();

    const { data: proposal, isLoading } = useQuery({
        queryKey: ['proposal', id],
        queryFn: async () => {
            const res = await axios.get(`/proposals/${id}`);
            return res.data;
        },
        enabled: Boolean(id),
    });

    const { data: negotiations } = useQuery({
        queryKey: ['negotiations', id],
        queryFn: async () => {
            const res = await axios.get(`/negotiations/proposal/${id}`);
            return res.data;
        },
        enabled: Boolean(id),
    });

    if (isLoading) return <div className="p-8">Loading...</div>;
    if (!proposal) return <div className="p-8">Proposal not found</div>;

    const isClient = proposal.project.clientId === user?.id;
    const isFreelancer = proposal.freelancerId === user?.id;

    return (
        <div className="max-w-4xl mx-auto p-6">
            <BackButton />

            <div className="bg-white rounded-lg shadow p-6 mt-4">
                <h1 className="text-2xl font-bold mb-4">Proposal for: {proposal.project.title}</h1>

                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                        <p className="text-sm text-gray-600">Freelancer</p>
                        <p className="font-medium">
                            {proposal.freelancer.profile.firstName} {proposal.freelancer.profile.lastName}
                        </p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-600">Status</p>
                        <span
                            className={`px-3 py-1 rounded text-sm ${proposal.status === 'ACCEPTED'
                                ? 'bg-green-100 text-green-800'
                                : proposal.status === 'REJECTED'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-yellow-100 text-yellow-800'
                                }`}
                        >
                            {proposal.status}
                        </span>
                    </div>
                </div>

                <div className="mb-6">
                    <h3 className="font-semibold mb-2">Cover Letter</h3>
                    <p className="text-gray-700 whitespace-pre-wrap">{proposal.coverLetter}</p>
                </div>

                <div className="mb-6">
                    <p className="text-sm text-gray-600">Submitted</p>
                    <p>{new Date(proposal.createdAt).toLocaleString()}</p>
                </div>
            </div>

            {/* Negotiation Card */}
            {(isClient || isFreelancer) && (
                <NegotiationCard
                    proposalId={proposal.id}
                    currentAmount={proposal.bidAmount}
                    negotiations={negotiations || []}
                    isClient={isClient}
                    isFreelancer={isFreelancer}
                    proposalStatus={proposal.status}
                />
            )}
        </div>
    );
}
