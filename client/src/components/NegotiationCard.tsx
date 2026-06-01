import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { useAuthStore } from '../store/authStore';

interface Negotiation {
    id: string;
    proposalId: string;
    proposerId: string;
    amount: number;
    message?: string;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COUNTERED';
    createdAt: string;
    proposer: {
        id: string;
        email: string;
        profile: {
            firstName: string;
            lastName: string;
        };
    };
}

interface NegotiationCardProps {
    proposalId: string;
    currentAmount: number;
    negotiations: Negotiation[];
    isClient: boolean;
    isFreelancer: boolean;
    proposalStatus?: string;
}

export default function NegotiationCard({
    proposalId,
    currentAmount,
    negotiations,
    isClient,
    isFreelancer,
    proposalStatus,
}: NegotiationCardProps) {
    const [showForm, setShowForm] = useState(false);
    const [amount, setAmount] = useState('');
    const [message, setMessage] = useState('');
    const queryClient = useQueryClient();
    const { user } = useAuthStore();

    const createNegotiation = useMutation({
        mutationFn: async (data: { proposalId: string; amount: number; message?: string }) => {
            const res = await axios.post('/negotiations', data);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['negotiations', proposalId] });
            queryClient.invalidateQueries({ queryKey: ['proposal', proposalId] });
            setShowForm(false);
            setAmount('');
            setMessage('');
        },
    });

    const respondToNegotiation = useMutation({
        mutationFn: async ({ id, action }: { id: string; action: 'ACCEPT' | 'REJECT' }) => {
            const res = await axios.put(`/negotiations/${id}/respond`, { action });
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['negotiations', proposalId] });
            queryClient.invalidateQueries({ queryKey: ['proposal', proposalId] });
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createNegotiation.mutate({
            proposalId,
            amount: parseFloat(amount),
            message: message || undefined,
        });
    };

    const latestNegotiation = negotiations[0];
    const hasAcceptedNegotiation = negotiations.some(n => n.status === 'ACCEPTED');
    const isProposalAccepted = proposalStatus === 'ACCEPTED';
    const canNegotiate = (isClient || isFreelancer) && !hasAcceptedNegotiation && !isProposalAccepted;
    const canRespond = latestNegotiation && latestNegotiation.status === 'PENDING' &&
        ((isClient && latestNegotiation.proposerId !== user?.id) || (isFreelancer && latestNegotiation.proposerId !== user?.id));

    // Note: The logic for canRespond above:
    // If Client: can respond if proposer is NOT client (so proposer is freelancer)
    // If Freelancer: can respond if proposer is NOT freelancer (so proposer is client)
    // Simplified: proposerId !== user.id

    return (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6">
            <div className="mb-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">Current Proposal Amount:</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">₹{currentAmount}</p>
            </div>

            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Negotiation History</h3>

            {negotiations.length === 0 ? (
                <p className="text-gray-600 dark:text-gray-400">No negotiations yet.</p>
            ) : (
                <div className="space-y-4">
                    {negotiations.map((neg) => (
                        <div
                            key={neg.id}
                            className={`p-3 rounded-md ${neg.proposerId === user?.id
                                ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700'
                                : 'bg-gray-50 dark:bg-gray-700/30 border border-gray-200 dark:border-gray-600'
                                }`}
                        >
                            <div className="flex justify-between items-center text-sm">
                                <span className="font-medium text-gray-800 dark:text-gray-200">
                                    {neg.proposerId === user?.id ? 'You' : neg.proposer.profile.firstName + ' ' + neg.proposer.profile.lastName} proposed:
                                </span>
                                <span className="font-semibold text-lg text-gray-900 dark:text-white">
                                    ₹{neg.amount.toLocaleString()}
                                </span>
                            </div>
                            {neg.message && (
                                <p className="text-gray-700 dark:text-gray-300 mt-1 text-sm italic">
                                    "{neg.message}"
                                </p>
                            )}
                            <div className="flex justify-between items-center text-xs mt-2">
                                <span
                                    className={`px-2 py-1 rounded-full text-white ${neg.status === 'ACCEPTED'
                                        ? 'bg-green-500'
                                        : neg.status === 'REJECTED'
                                            ? 'bg-red-500'
                                            : 'bg-yellow-500'
                                        }`}
                                >
                                    {neg.status}
                                </span>
                                <span className="text-gray-500 dark:text-gray-400">
                                    {new Date(neg.createdAt).toLocaleString()}
                                </span>
                            </div>

                            {/* Response Buttons */}
                            {canRespond && neg.id === latestNegotiation.id && (
                                <div className="mt-3 flex gap-2">
                                    <button
                                        onClick={() =>
                                            respondToNegotiation.mutate({ id: neg.id, action: 'ACCEPT' })
                                        }
                                        className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                                        disabled={respondToNegotiation.isPending}
                                    >
                                        Accept
                                    </button>
                                    <button
                                        onClick={() =>
                                            respondToNegotiation.mutate({ id: neg.id, action: 'REJECT' })
                                        }
                                        className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                                        disabled={respondToNegotiation.isPending}
                                    >
                                        Reject
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* New Negotiation Form */}
            {canNegotiate && !canRespond && (
                <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                    {!showForm ? (
                        <button
                            onClick={() => setShowForm(true)}
                            className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                            Propose New Amount
                        </button>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-900 dark:text-white">Proposed Amount (₹)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-900 dark:text-white">Message (Optional)</label>
                                <textarea
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                                    rows={3}
                                    placeholder="Explain your offer..."
                                />
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="submit"
                                    className="flex-1 px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                    disabled={createNegotiation.isPending}
                                >
                                    {createNegotiation.isPending ? 'Sending...' : 'Send Offer'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-white rounded hover:bg-gray-400 dark:hover:bg-gray-500"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            )}
        </div>
    );
}
