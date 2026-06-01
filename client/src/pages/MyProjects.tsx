import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Briefcase, MessageSquare, Eye, Calendar, DollarSign } from 'lucide-react';
import api from '../api/axios';
import { Button } from '../components/ui/Button';
import { ProjectCardSkeleton } from '../components/Skeleton';

const MyProjects = () => {
    const { data: projects = [], isLoading } = useQuery({
        queryKey: ['projects', 'mine'],
        queryFn: async () => {
            const { data } = await api.get('/projects/my');
            return data;
        },
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'OPEN':
                return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
            case 'IN_PROGRESS':
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
            case 'COMPLETED':
                return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
            case 'CANCELLED':
                return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
            default:
                return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300';
        }
    };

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
        <div className="space-y-6">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-between items-center"
            >
                <div>
                    <h1 className="text-3xl font-bold text-foreground">My Projects</h1>
                    <p className="text-muted-foreground mt-1">Manage your posted projects</p>
                </div>
                <Link to="/projects/new">
                    <Button className="btn-primary flex items-center gap-2">
                        <Plus className="w-5 h-5" />
                        Post New Project
                    </Button>
                </Link>
            </motion.div>

            {/* Projects Grid */}
            {isLoading ? (
                <div className="grid gap-6">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <ProjectCardSkeleton key={index} />
                    ))}
                </div>
            ) : !projects.length ? (
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="card p-16 text-center"
                >
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-muted rounded-full mb-6">
                        <Briefcase className="w-10 h-10 text-muted-foreground" />
                    </div>
                    <h3 className="text-xl font-semibold text-foreground mb-2">No Projects Yet</h3>
                    <p className="text-muted-foreground mb-6">You haven't posted any projects yet.</p>
                    <Link to="/projects/new">
                        <Button className="btn-primary flex items-center gap-2 mx-auto">
                            <Plus className="w-5 h-5" />
                            Post Your First Project
                        </Button>
                    </Link>
                </motion.div>
            ) : (
                <motion.div
                    variants={container}
                    initial="hidden"
                    animate="show"
                    className="grid gap-6"
                >
                    {projects.map((project: any) => (
                        <motion.div
                            key={project.id}
                            variants={item}
                            className="card p-6 hover:shadow-lg transition-all duration-300"
                        >
                            <div className="flex justify-between items-start gap-4">
                                <div className="flex-1">
                                    <div className="flex items-start gap-3 mb-3">
                                        <div className="p-2 bg-primary/10 dark:bg-primary/20 rounded-lg">
                                            <Briefcase className="w-5 h-5 text-primary" />
                                        </div>
                                        <div className="flex-1">
                                            <Link
                                                to={`/projects/${project.id}`}
                                                className="text-xl font-semibold text-foreground hover:text-primary transition-colors"
                                            >
                                                {project.title}
                                            </Link>
                                            <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                                                <div className="flex items-center gap-1">
                                                    <Calendar className="w-4 h-4" />
                                                    {new Date(project.createdAt).toLocaleDateString()}
                                                </div>
                                                <span className={`badge ${getStatusColor(project.status)}`}>
                                                    {project.status.replace('_', ' ')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <p className="text-muted-foreground line-clamp-2 mb-4">
                                        {project.description}
                                    </p>

                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <MessageSquare className="w-4 h-4" />
                                            <span>{project.proposals.length} Proposals</span>
                                        </div>
                                        <Link to={`/projects/${project.id}`}>
                                            <Button variant="outline" size="sm" className="flex items-center gap-2">
                                                <Eye className="w-4 h-4" />
                                                View Details
                                            </Button>
                                        </Link>
                                    </div>
                                </div>

                                <div className="text-right">
                                    <div className="flex items-center gap-1 text-2xl font-bold text-primary">
                                        ₹{project.budget}
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">Budget</p>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </motion.div>
            )}
        </div>
    );
};

export default MyProjects;
