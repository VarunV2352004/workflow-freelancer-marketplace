import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';
import api from '../api/axios';
import { DashboardStatSkeleton } from '../components/Skeleton';
import {
    MessageSquare,
    Briefcase,
    FileText,
    Users,
    TrendingUp,
    Clock,
    CheckCircle,
    ArrowRight,
    Sparkles
} from 'lucide-react';
import { io } from 'socket.io-client';
import { formatCurrency } from '../utils/currency';

const Dashboard = () => {
    const { user } = useAuthStore();
    const isClient = user?.role === 'CLIENT';
    const isFreelancer = user?.role === 'FREELANCER';
    const isAdmin = user?.role === 'ADMIN';

    const { data: myProjects = [], isLoading: projectsLoading } = useQuery({
        queryKey: ['projects', 'mine', { enabled: isClient }],
        queryFn: async () => {
            const { data } = await api.get('/projects/my');
            return data;
        },
        enabled: isClient,
    });

    const { data: myProposals = [], isLoading: proposalsLoading } = useQuery({
        queryKey: ['proposals', 'mine', { enabled: isFreelancer }],
        queryFn: async () => {
            const { data } = await api.get('/proposals/my');
            return data;
        },
        enabled: isFreelancer,
    });

    const { data: adminStats, isLoading: adminLoading } = useQuery({
        queryKey: ['admin', 'stats', { enabled: isAdmin }],
        queryFn: async () => {
            const { data } = await api.get('/admin/stats');
            return data;
        },
        enabled: isAdmin,
    });

    const { data: recommendations = [] } = useQuery({
        queryKey: ['recommendations', 'preview'],
        queryFn: async () => {
            const { data } = await api.get('/recommendations/projects?limit=3');
            return data.recommendations || [];
        },
        enabled: isFreelancer,
    });

    const isLoading = projectsLoading || proposalsLoading || adminLoading;

    const primaryStat = isClient
        ? myProjects.filter((p: any) => p.status !== 'COMPLETED').length
        : isFreelancer
            ? myProposals.filter((p: any) => p.status === 'PENDING').length
            : adminStats?.projects ?? 0;

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const item = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 }
    };

    return (
        <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="space-y-8"
        >
            {/* Welcome Header */}
            <motion.div
                variants={item}
                className="card p-8"
            >
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div>
                        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2 flex items-center gap-2">
                            Welcome back,{' '}
                            <span className="gradient-text">{user?.profile?.firstName}</span>
                            <Sparkles className="w-6 h-6 text-primary" />
                        </h1>
                        <p className="text-muted-foreground text-lg">
                            {isClient
                                ? 'Manage your projects and find the best talent.'
                                : isFreelancer
                                    ? 'Find new work and manage your proposals.'
                                    : 'Monitor the health of the marketplace.'}
                        </p>
                    </div>
                    {isClient && (
                        <Link to="/projects/new">
                            <Button size="lg" className="btn-primary shadow-lg">
                                Post New Project
                                <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                        </Link>
                    )}
                    {isFreelancer && (
                        <Link to="/projects">
                            <Button size="lg" className="btn-primary shadow-lg">
                                Find Work
                                <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                        </Link>
                    )}
                    {isAdmin && (
                        <Link to="/admin">
                            <Button size="lg" className="btn-primary shadow-lg">
                                Admin Panel
                                <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                        </Link>
                    )}
                </div>
            </motion.div>

            {/* Stats Grid */}
            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <DashboardStatSkeleton />
                    <DashboardStatSkeleton />
                    <DashboardStatSkeleton />
                </div>
            ) : (
                <motion.div variants={container} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Stat Card 1 */}
                    <motion.div variants={item}>
                        <Link
                            to={isClient ? '/projects/my' : isFreelancer ? '/proposals/my' : '/admin/projects'}
                            className="block group"
                        >
                            <div className="card-elevated p-6 hover:scale-[1.02] transition-all duration-300 cursor-pointer relative overflow-hidden">
                                {/* Gradient Accent */}
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-secondary"></div>

                                {/* Icon */}
                                <div className="flex items-center justify-between mb-4">
                                    <div className="p-3 bg-primary/10 dark:bg-primary/20 rounded-xl group-hover:bg-primary/20 dark:group-hover:bg-primary/30 transition-colors">
                                        <Briefcase className="w-6 h-6 text-primary" />
                                    </div>
                                    <TrendingUp className="w-5 h-5 text-green-500" />
                                </div>

                                {/* Content */}
                                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                                    {isClient ? 'Active Projects' : isFreelancer ? 'Pending Proposals' : 'Total Projects'}
                                </h3>
                                <p className="text-4xl font-bold text-foreground">{primaryStat}</p>
                            </div>
                        </Link>
                    </motion.div>

                    {/* Stat Card 2 */}
                    <motion.div variants={item}>
                        <Link
                            to={isClient ? '/projects/my' : isFreelancer ? '/proposals/my' : '/admin/users'}
                            className="block group"
                        >
                            <div className="card-elevated p-6 hover:scale-[1.02] transition-all duration-300 cursor-pointer relative overflow-hidden">
                                {/* Gradient Accent */}
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-500 to-emerald-600"></div>

                                {/* Icon */}
                                <div className="flex items-center justify-between mb-4">
                                    <div className="p-3 bg-green-500/10 dark:bg-green-500/20 rounded-xl group-hover:bg-green-500/20 dark:group-hover:bg-green-500/30 transition-colors">
                                        {isAdmin ? (
                                            <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
                                        ) : (
                                            <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                                        )}
                                    </div>
                                    <TrendingUp className="w-5 h-5 text-green-500" />
                                </div>

                                {/* Content */}
                                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                                    {isAdmin ? 'Total Users' : isClient ? 'Milestones' : 'Accepted Proposals'}
                                </h3>
                                <p className="text-4xl font-bold text-foreground">
                                    {isClient
                                        ? myProjects.reduce((sum: number, p: any) => sum + p.milestones.length, 0)
                                        : isFreelancer
                                            ? myProposals.filter((p: any) => p.status === 'ACCEPTED').length
                                            : adminStats?.users ?? 0}
                                </p>
                            </div>
                        </Link>
                    </motion.div>

                    {/* Stat Card 3 - Messages */}
                    <motion.div variants={item}>
                        <Link to="/messages" className="block group">
                            <div className="card-elevated p-6 hover:scale-[1.02] transition-all duration-300 cursor-pointer relative overflow-hidden">
                                {/* Gradient Accent */}
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-pink-600"></div>

                                {/* Icon */}
                                <div className="flex items-center justify-between mb-4">
                                    <div className="p-3 bg-purple-500/10 dark:bg-purple-500/20 rounded-xl group-hover:bg-purple-500/20 dark:group-hover:bg-purple-500/30 transition-colors">
                                        <MessageSquare className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                                    </div>
                                    <span className="text-xs font-medium text-green-600 dark:text-green-400 bg-green-500/10 dark:bg-green-500/20 px-2 py-1 rounded-full">
                                        Active
                                    </span>
                                </div>

                                {/* Content */}
                                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                                    Unread Messages
                                </h3>
                                <div className="flex items-baseline gap-2">
                                    <UnreadMessagesCount />
                                    <span className="text-sm text-muted-foreground">in inbox</span>
                                </div>
                            </div>
                        </Link>
                    </motion.div>
                </motion.div>
            )}

            {/* Quick Actions */}
            <motion.div variants={item} className="card p-8">
                <h2 className="text-2xl font-bold text-foreground mb-6">Quick Actions</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Link
                        to="/projects"
                        className="p-6 border border-border rounded-xl hover:border-primary/50 hover:bg-primary/5 dark:hover:bg-primary/10 transition-all duration-300 group cursor-pointer"
                    >
                        <div className="w-12 h-12 bg-primary/10 dark:bg-primary/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary/20 dark:group-hover:bg-primary/30 group-hover:scale-110 transition-all duration-300">
                            <Briefcase className="w-6 h-6 text-primary" />
                        </div>
                        <h3 className="font-semibold text-foreground mb-1">Browse Projects</h3>
                        <p className="text-sm text-muted-foreground">Find new opportunities</p>
                    </Link>

                    {isClient && (
                        <Link
                            to="/projects/my"
                            className="p-6 border border-border rounded-xl hover:border-green-500/50 hover:bg-green-500/5 dark:hover:bg-green-500/10 transition-all duration-300 group cursor-pointer"
                        >
                            <div className="w-12 h-12 bg-green-500/10 dark:bg-green-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-green-500/20 dark:group-hover:bg-green-500/30 group-hover:scale-110 transition-all duration-300">
                                <FileText className="w-6 h-6 text-green-600 dark:text-green-400" />
                            </div>
                            <h3 className="font-semibold text-foreground mb-1">My Projects</h3>
                            <p className="text-sm text-muted-foreground">Manage your listings</p>
                        </Link>
                    )}

                    {isClient && (
                        <Link
                            to="/projects/new"
                            className="p-6 border border-border rounded-xl hover:border-purple-500/50 hover:bg-purple-500/5 dark:hover:bg-purple-500/10 transition-all duration-300 group cursor-pointer"
                        >
                            <div className="w-12 h-12 bg-purple-500/10 dark:bg-purple-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-purple-500/20 dark:group-hover:bg-purple-500/30 group-hover:scale-110 transition-all duration-300">
                                <svg
                                    className="w-6 h-6 text-purple-600 dark:text-purple-400"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 4v16m8-8H4"
                                    />
                                </svg>
                            </div>
                            <h3 className="font-semibold text-foreground mb-1">Post Project</h3>
                            <p className="text-sm text-muted-foreground">Create new listing</p>
                        </Link>
                    )}

                    {isFreelancer && (
                        <Link
                            to="/proposals/my"
                            className="p-6 border border-border rounded-xl hover:border-blue-500/50 hover:bg-blue-500/5 dark:hover:bg-blue-500/10 transition-all duration-300 group cursor-pointer"
                        >
                            <div className="w-12 h-12 bg-blue-500/10 dark:bg-blue-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-blue-500/20 dark:group-hover:bg-blue-500/30 group-hover:scale-110 transition-all duration-300">
                                <FileText className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                            </div>
                            <h3 className="font-semibold text-foreground mb-1">My Proposals</h3>
                            <p className="text-sm text-muted-foreground">Track submissions</p>
                        </Link>
                    )}

                    <Link
                        to="/messages"
                        className="p-6 border border-border rounded-xl hover:border-pink-500/50 hover:bg-pink-500/5 dark:hover:bg-pink-500/10 transition-all duration-300 group cursor-pointer"
                    >
                        <div className="w-12 h-12 bg-pink-500/10 dark:bg-pink-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-pink-500/20 dark:group-hover:bg-pink-500/30 group-hover:scale-110 transition-all duration-300">
                            <MessageSquare className="w-6 h-6 text-pink-600 dark:text-pink-400" />
                        </div>
                        <h3 className="font-semibold text-foreground mb-1">Messages</h3>
                        <p className="text-sm text-muted-foreground">Chat with others</p>
                    </Link>
                </div>
            </motion.div>

            {/* Recent Activity Section */}
            {isClient && myProjects.length > 0 && (
                <motion.div variants={item} className="card p-8">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-bold text-foreground">Recent Projects</h2>
                        <Link to="/projects/my">
                            <Button variant="ghost" size="sm">
                                View All
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </Link>
                    </div>
                    <div className="space-y-4">
                        {myProjects.slice(0, 3).map((project: any) => (
                            <Link
                                key={project.id}
                                to={`/projects/${project.id}`}
                                className="block p-4 border border-border rounded-lg hover:border-primary/50 hover:bg-primary/5 dark:hover:bg-primary/10 transition-all duration-200"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-foreground mb-1">{project.title}</h3>
                                        <p className="text-sm text-muted-foreground line-clamp-1">
                                            {project.description}
                                        </p>
                                    </div>
                                    <span className={`badge ${project.status === 'COMPLETED' ? 'badge-success' : project.status === 'IN_PROGRESS' ? 'badge-default' : 'badge-warning'
                                        }`}>
                                        {project.status.replace('_', ' ')}
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </motion.div>
            )}

            {isFreelancer && myProposals.length > 0 && (
                <motion.div variants={item} className="card p-8">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-bold text-foreground">Recent Proposals</h2>
                        <Link to="/proposals/my">
                            <Button variant="ghost" size="sm">
                                View All
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </Link>
                    </div>
                    <div className="space-y-4">
                        {myProposals.slice(0, 3).map((proposal: any) => (
                            <div
                                key={proposal.id}
                                className="p-4 border border-border rounded-lg"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-foreground mb-1">
                                            {proposal.project?.title || 'Project'}
                                        </h3>
                                        <p className="text-sm text-muted-foreground">
                                            Bid: ₹{formatCurrency(proposal.bidAmount)}
                                        </p>
                                    </div>
                                    <span className={`badge ${proposal.status === 'ACCEPTED' ? 'badge-success' : proposal.status === 'REJECTED' ? 'badge-error' : 'badge-warning'
                                        }`}>
                                        {proposal.status}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}

            {isFreelancer && recommendations.length > 0 && (
                <motion.div variants={item} className="card p-8">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-bold text-foreground">Recommended for You</h2>
                        <Link to="/projects">
                            <Button variant="ghost" size="sm">
                                View All
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {recommendations.map((project: any) => (
                            <Link
                                key={project.id}
                                to={`/projects/${project.id}`}
                                className="block group"
                            >
                                <div className="card-elevated p-6 h-full hover:scale-[1.02] transition-all duration-300">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="p-3 bg-primary/10 dark:bg-primary/20 rounded-xl">
                                            <Briefcase className="w-6 h-6 text-primary" />
                                        </div>
                                        <span className="badge badge-success">
                                            {project.matchScore}% Match
                                        </span>
                                    </div>
                                    <h3 className="font-semibold text-foreground mb-2 line-clamp-1">
                                        {project.title}
                                    </h3>
                                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                                        {project.description}
                                    </p>
                                    <div className="flex flex-wrap gap-2 mb-4">
                                        {project.skillsRequired?.slice(0, 3).map((skill: string) => (
                                            <span key={skill} className="text-xs bg-muted px-2 py-1 rounded-md">
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-medium text-foreground">
                                            ₹{formatCurrency(project.budget)}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {new Date(project.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </motion.div>
            )}
        </motion.div>
    );
};

// Unread Messages Count Component
const UnreadMessagesCount = () => {
    const { user, token } = useAuthStore();
    const [count, setCount] = useState(0);

    const fetchUnread = async () => {
        try {
            const { data } = await api.get('/messages/unread/count');
            setCount(data.count || 0);
        } catch {
            setCount(0);
        }
    };

    useEffect(() => {
        fetchUnread();

        if (user && token) {
            const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001', {
                auth: { token }
            });

            socket.on('unread:update', () => {
                fetchUnread();
            });

            return () => {
                socket.disconnect();
            };
        }
    }, [user, token]);

    return <p className="text-4xl font-bold text-foreground">{count}</p>;
};

export default Dashboard;
