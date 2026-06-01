import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuthStore } from '../store/authStore';
import { BackButton } from '../components/BackButton';
import ReportDisputeModal from '../components/ReportDisputeModal';
import ReviewModal from '../components/ReviewModal';
import DeliverMilestoneModal from '../components/DeliverMilestoneModal';
import { FileText, Download } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { formatCurrency } from '../utils/currency';

const ProjectDetails = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user } = useAuthStore();

    const [bidAmount, setBidAmount] = useState('');
    const [coverLetter, setCoverLetter] = useState('');
    const [proposalError, setProposalError] = useState('');
    const [proposalSuccess, setProposalSuccess] = useState('');
    const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [isDeliverModalOpen, setIsDeliverModalOpen] = useState(false);
    const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(null);

    const { data: project, isLoading } = useQuery({
        queryKey: ['project', id],
        queryFn: async () => {
            const { data } = await api.get(`/projects/${id}`);
            return data;
        },
        enabled: Boolean(id),
    });

    const { data: projectFiles } = useQuery({
        queryKey: ['project-files', id],
        queryFn: async () => {
            const { data } = await api.get(`/files/project/${id}`);
            return data;
        },
        enabled: Boolean(id) && Boolean(user),
    });

    // Fetch negotiations for all proposals
    const { data: allNegotiations } = useQuery({
        queryKey: ['negotiations', 'project', id],
        queryFn: async () => {
            if (!project?.proposals) return {};
            const negotiationsMap: any = {};
            await Promise.all(
                project.proposals.map(async (proposal: any) => {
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
        enabled: Boolean(project?.proposals) && project?.proposals.length > 0,
    });

    const submitProposal = useMutation({
        mutationFn: () =>
            api.post('/proposals', {
                projectId: id,
                bidAmount: parseFloat(bidAmount),
                coverLetter,
            }),
        onSuccess: () => {
            setProposalSuccess('Proposal submitted successfully!');
            setBidAmount('');
            setCoverLetter('');
            queryClient.invalidateQueries({ queryKey: ['project', id] });
        },
        onError: (err: any) => {
            setProposalError(err.response?.data?.message || 'Failed to submit proposal');
        },
    });

    const acceptProposal = useMutation({
        mutationFn: (proposalId: string) => api.put(`/proposals/${proposalId}/accept`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['project', id] });
        },
    });

    const fundMilestone = useMutation({
        mutationFn: (milestoneId: string) => api.post(`/milestones/${milestoneId}/fund`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['project', id] });
        },
    });

    // deliverMilestone mutation moved to modal

    const approveMilestone = useMutation({
        mutationFn: (milestoneId: string) => api.put(`/milestones/${milestoneId}/approve`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['project', id] });
        },
    });

    const updateProjectStatus = useMutation({
        mutationFn: (status: string) => api.patch(`/projects/${id}/status`, { status }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['project', id] });
        },
    });

    if (isLoading) return <div className="p-8 text-center">Loading project details...</div>;
    if (!project) return <div className="p-8 text-center">Project not found</div>;

    const isClient = user?.role === 'CLIENT';
    const isOwner = isClient && user?.id === project.client?.id;
    const hasProposed = project.proposals?.some((p: any) => p.freelancer.id === user?.id);
    const isAssignedFreelancer = user?.id === project.assignedFreelancerId;

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="mb-4">
                <BackButton />
            </div>

            <div className="card p-8">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">{project.title}</h1>
                        <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                            <span>Posted {new Date(project.createdAt).toLocaleDateString()}</span>
                            <span>•</span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${project.status === 'OPEN'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                                }`}>
                                {project.status}
                            </span>
                        </div>
                    </div>
                    <div className="text-3xl font-bold text-primary">₹{formatCurrency(project.budget)}</div>
                </div>

                <div className="space-y-6">
                    <div>
                        <h3 className="text-lg font-semibold text-foreground mb-3">Description</h3>
                        <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                            {project.description}
                        </p>
                    </div>

                    <div>
                        <h3 className="text-lg font-semibold text-foreground mb-3">Skills Required</h3>
                        <div className="flex flex-wrap gap-2">
                            {project.tags.map((tag: string, index: number) => (
                                <span
                                    key={index}
                                    className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium"
                                >
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Project Files Section */}
                    {projectFiles && projectFiles.length > 0 && (
                        <div>
                            <h3 className="text-lg font-semibold text-foreground mb-3">Project Files</h3>
                            <div className="space-y-2">
                                {projectFiles.map((file: any) => (
                                    <div
                                        key={file.id}
                                        className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <FileText className="w-5 h-5 text-primary" />
                                            <div>
                                                <p className="font-medium text-foreground">{file.name}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {(file.size / 1024).toFixed(2)} KB
                                                    {file.proposalId && ' • From Proposal'}
                                                    {file.milestoneId && ' • From Milestone'}
                                                </p>
                                            </div>
                                        </div>
                                        <a
                                            href={file.url}
                                            download
                                            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 rounded-lg transition-colors"
                                        >
                                            <Download className="w-4 h-4" />
                                            Download
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-8 pt-6 border-t border-border">
                    <div className="flex flex-wrap gap-3">
                        {!isClient && (
                            <Button onClick={() => navigate(`/chat/${project.id}`)}>
                                Message Client
                            </Button>
                        )}
                        {isAssignedFreelancer && (
                            <div className="flex items-center gap-2">
                                <label htmlFor="status-select" className="text-sm font-medium text-foreground">
                                    Update Status:
                                </label>
                                <select
                                    id="status-select"
                                    value={project.status}
                                    onChange={(e) => updateProjectStatus.mutate(e.target.value)}
                                    className="px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                    disabled={updateProjectStatus.isPending || project.status === 'COMPLETED' || project.status === 'CANCELLED'}
                                >
                                    <option value="IN_PROGRESS">In Progress</option>
                                    <option value="COMPLETED">Completed</option>
                                </select>
                                {project.status === 'COMPLETED' && (
                                    <span className="text-xs text-green-600 dark:text-green-400">✓ Project completed</span>
                                )}
                            </div>
                        )}
                        {user && (
                            <Button
                                variant="outline"
                                className="text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-950"
                                onClick={() => setIsDisputeModalOpen(true)}
                            >
                                Report Dispute
                            </Button>
                        )}
                        {isOwner && project.status === 'COMPLETED' && !project.review && (
                            <Button
                                onClick={() => setIsReviewModalOpen(true)}
                                className="bg-yellow-500 hover:bg-yellow-600 text-white"
                            >
                                Leave Review
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Milestones Section */}
            {project.milestones && project.milestones.length > 0 && (
                <div className="card p-6">
                    <h2 className="text-xl font-bold mb-4">Milestones</h2>
                    <div className="space-y-4">
                        {project.milestones.map((milestone: any) => (
                            <div
                                key={milestone.id}
                                className="border border-border rounded-lg p-4 flex flex-col gap-2"
                            >
                                <div className="flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold text-foreground">{milestone.title}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Due{' '}
                                            {milestone.dueDate &&
                                                new Date(milestone.dueDate).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <span className="text-lg font-bold text-foreground">
                                        ₹{formatCurrency(milestone.amount)}
                                    </span>
                                </div>
                                <p className="text-muted-foreground">{milestone.description}</p>
                                <div className="flex gap-2 items-center">
                                    {isOwner && milestone.status === 'PENDING' && (
                                        <Button
                                            size="sm"
                                            onClick={() => fundMilestone.mutate(milestone.id)}
                                            disabled={fundMilestone.isPending}
                                        >
                                            Fund
                                        </Button>
                                    )}
                                    {isOwner && milestone.status === 'DELIVERED' && (
                                        <Button
                                            size="sm"
                                            onClick={() => approveMilestone.mutate(milestone.id)}
                                            disabled={approveMilestone.isPending}
                                        >
                                            Approve
                                        </Button>
                                    )}
                                    {isAssignedFreelancer && milestone.status === 'FUNDED' && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                setSelectedMilestoneId(milestone.id);
                                                setIsDeliverModalOpen(true);
                                            }}
                                        >
                                            Mark Delivered
                                        </Button>
                                    )}
                                    <span className={`text-xs uppercase tracking-wide font-medium px-2 py-1 rounded ${milestone.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                                        milestone.status === 'FUNDED' ? 'bg-blue-100 text-blue-800' :
                                            milestone.status === 'DELIVERED' ? 'bg-purple-100 text-purple-800' :
                                                'bg-green-100 text-green-800'
                                        }`}>
                                        {milestone.status}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Proposals Section */}
            {isOwner && (
                <div className="space-y-6">
                    <h2 className="text-2xl font-bold text-foreground">
                        Proposals ({project.proposals?.length || 0})
                    </h2>
                    {project.proposals?.length === 0 ? (
                        <div className="text-center py-12 card rounded-xl border border-dashed border-border text-muted-foreground">
                            No proposals yet.
                        </div>
                    ) : (
                        project.proposals?.map((proposal: any) => {
                            const negotiations = allNegotiations?.[proposal.id] || [];
                            const pendingNegotiation = negotiations.find((n: any) => n.status === 'PENDING' && n.proposerId !== user?.id);
                            const hasNegotiations = negotiations.length > 0;

                            return (
                                <div key={proposal.id} className={`card p-6 ${pendingNegotiation ? 'border-l-4 border-l-orange-500 bg-orange-50 dark:bg-orange-950/20' : ''}`}>
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <h3 className="text-lg font-bold text-foreground">
                                                    {proposal.freelancer.profile?.firstName}{' '}
                                                    {proposal.freelancer.profile?.lastName}
                                                </h3>
                                                <Badge variant={proposal.status === 'PENDING' ? 'default' : proposal.status === 'ACCEPTED' ? 'secondary' : 'error'}>
                                                    {proposal.status}
                                                </Badge>
                                                {pendingNegotiation && (
                                                    <Badge className="bg-orange-500 hover:bg-orange-600 text-white animate-pulse">
                                                        New Negotiation!
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-sm text-muted-foreground">
                                                {proposal.freelancer.email}
                                            </p>
                                            {hasNegotiations && (
                                                <p className="text-sm text-orange-600 dark:text-orange-400 mt-1">
                                                    {negotiations.length} negotiation{negotiations.length > 1 ? 's' : ''}
                                                </p>
                                            )}
                                        </div>
                                        <div className="text-xl font-bold text-foreground">
                                            ₹{formatCurrency(proposal.bidAmount)}
                                        </div>
                                    </div>
                                    <div className="bg-muted p-4 rounded-lg mb-6">
                                        <p className="text-foreground italic">{proposal.coverLetter}</p>
                                    </div>
                                    <div className="flex gap-4 justify-end">
                                        <Button
                                            variant="outline"
                                            onClick={() => navigate(`/chat/${project.id}`)}
                                        >
                                            Message Freelancer
                                        </Button>
                                        <Button
                                            variant={pendingNegotiation ? "primary" : "outline"}
                                            onClick={() => navigate(`/proposals/${proposal.id}`)}
                                        >
                                            {pendingNegotiation ? 'View Negotiation' : 'View & Negotiate'}
                                        </Button>
                                        {proposal.status === 'PENDING' && project.status === 'OPEN' && (
                                            <Button
                                                onClick={() => acceptProposal.mutate(proposal.id)}
                                                disabled={acceptProposal.isPending}
                                            >
                                                Accept Proposal
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            )}

            {/* Submit Proposal Section */}
            {!isClient && !hasProposed && project.status === 'OPEN' && (
                <div className="card p-8">
                    <h2 className="text-xl font-bold text-foreground mb-6">Submit a Proposal</h2>

                    {proposalSuccess && (
                        <div className="bg-green-50 text-green-700 p-4 rounded-lg mb-6 border border-green-200">
                            {proposalSuccess}
                        </div>
                    )}

                    {proposalError && (
                        <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-6 border border-red-200">
                            {proposalError}
                        </div>
                    )}

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            submitProposal.mutate();
                        }}
                        className="space-y-6"
                    >
                        <Input
                            label="Bid Amount (₹)"
                            type="number"
                            value={bidAmount}
                            onChange={(e) => setBidAmount(e.target.value)}
                            required
                            placeholder="Enter your bid amount"
                            className="text-lg"
                        />

                        <div>
                            <label
                                className="block text-sm font-medium text-foreground mb-1"
                                htmlFor="cover-letter"
                            >
                                Cover Letter
                            </label>
                            <textarea
                                id="cover-letter"
                                value={coverLetter}
                                onChange={(e) => setCoverLetter(e.target.value)}
                                required
                                minLength={20}
                                rows={6}
                                className="textarea-field"
                                placeholder="Explain why you are the best fit for this project... (Minimum 20 characters)"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                                Minimum 20 characters required.
                            </p>
                        </div>

                        <div className="flex justify-end">
                            <Button type="submit" disabled={submitProposal.isPending} className="px-8">
                                {submitProposal.isPending ? 'Submitting...' : 'Submit Proposal'}
                            </Button>
                        </div>
                    </form>
                </div>
            )}

            {!isClient && hasProposed && (
                <div className="card p-8 text-center bg-primary/10 dark:bg-primary/20 border border-primary/20">
                    <div className="w-16 h-16 bg-primary/20 dark:bg-primary/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg
                            className="w-8 h-8 text-primary"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 13l4 4L19 7"
                            />
                        </svg>
                    </div>
                    <h2 className="text-xl font-bold text-foreground mb-2">Proposal Submitted</h2>
                    <p className="text-muted-foreground">
                        You have already submitted a proposal for this project. Good luck!
                    </p>
                </div>
            )}

            <ReportDisputeModal
                isOpen={isDisputeModalOpen}
                onClose={() => setIsDisputeModalOpen(false)}
                projectId={project.id}
                reportedId={user?.role === 'CLIENT' ? project.assignedFreelancerId : project.clientId}
            />

            {isReviewModalOpen && (
                <ReviewModal
                    projectId={project.id}
                    onClose={() => setIsReviewModalOpen(false)}
                    onSuccess={() => {
                        queryClient.invalidateQueries({ queryKey: ['project', id] });
                        setIsReviewModalOpen(false);
                    }}
                />
            )}

            {isDeliverModalOpen && selectedMilestoneId && (
                <DeliverMilestoneModal
                    isOpen={isDeliverModalOpen}
                    onClose={() => setIsDeliverModalOpen(false)}
                    milestoneId={selectedMilestoneId}
                    projectId={project.id}
                />
            )}
        </div>
    );
};

export default ProjectDetails;
