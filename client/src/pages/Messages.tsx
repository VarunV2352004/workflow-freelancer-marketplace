import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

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

const Messages = () => {
    const { user } = useAuthStore();
    const { data: projects = [], isLoading } = useQuery({
        queryKey: ['projects', 'my'],
        queryFn: async () => {
            const { data } = await api.get('/projects/my');
            return data;
        },
    });

    if (isLoading) {
        return (
            <div className="p-8 space-y-4">
                <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mb-8"></div>
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-32 bg-gray-100 rounded-lg animate-pulse"></div>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-5xl mx-auto p-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Messages</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">
                        Select a project to start chatting
                    </p>
                </div>
            </div>

            <motion.div
                variants={container}
                initial="hidden"
                animate="show"
                className="grid gap-4"
            >
                {projects
                    .sort((a: any, b: any) => (b.unreadCount || 0) - (a.unreadCount || 0))
                    .map((project: any) => {
                        const isClient = user?.id === project.clientId;
                        const otherParty = isClient ? project.assignedFreelancer : project.client;
                        const hasUnread = project.unreadCount > 0;

                        return (
                            <motion.div key={project.id} variants={item}>
                                <Link to={`/chat/${project.id}`}>
                                    <Card className={`transition-all duration-300 cursor-pointer ${hasUnread
                                            ? 'border-l-4 border-l-red-500 bg-red-50 dark:bg-red-950/30 shadow-lg'
                                            : 'border-l-4 border-l-transparent hover:shadow-md'
                                        }`}>
                                        <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                            <div className="w-full sm:w-auto">
                                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1 flex items-center gap-2 flex-wrap">
                                                    {project.title}
                                                    {hasUnread && (
                                                        <span className="flex h-2 w-2 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
                                                    )}
                                                </h3>
                                                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                                                    <span>
                                                        {isClient ? 'Freelancer:' : 'Client:'}
                                                    </span>
                                                    <span className="font-medium text-gray-700 dark:text-gray-300 truncate max-w-[150px] sm:max-w-xs">
                                                        {otherParty?.profile?.firstName || otherParty?.email || 'Unassigned'}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
                                                {hasUnread && (
                                                    <Badge className="bg-red-500 hover:bg-red-600 text-white border-none animate-pulse shadow-sm whitespace-nowrap">
                                                        {project.unreadCount} new
                                                    </Badge>
                                                )}
                                                <Badge variant={project.status === 'COMPLETED' ? 'secondary' : 'default'} className="whitespace-nowrap">
                                                    {project.status}
                                                </Badge>
                                                <Button variant={hasUnread ? "primary" : "ghost"} size="sm" className="whitespace-nowrap ml-auto sm:ml-0">
                                                    Open Chat →
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </Link>
                            </motion.div>
                        );
                    })}

                {!projects.length && (
                    <motion.div variants={item} className="text-center py-12">
                        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-8 inline-block">
                            <p className="text-gray-500 dark:text-gray-400 text-lg">
                                No active conversations found.
                            </p>
                            <Link to="/projects" className="mt-4 inline-block">
                                <Button>Browse Projects</Button>
                            </Link>
                        </div>
                    </motion.div>
                )}
            </motion.div>
        </div>
    );
};

export default Messages;
