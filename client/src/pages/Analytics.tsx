import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { io } from 'socket.io-client';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';

const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001');

const Analytics = () => {
    const queryClient = useQueryClient();
    const { user } = useAuthStore();

    const { data: stats, isLoading } = useQuery({
        queryKey: ['analytics', 'freelancer'],
        queryFn: async () => {
            const { data } = await api.get('/analytics/freelancer');
            return data;
        },
        staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
        gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    });

    // Subscribe to real-time analytics updates
    useEffect(() => {
        if (!user?.id) return;

        const handleAnalyticsUpdate = ({ userId }: { userId: string }) => {
            if (userId === user.id) {
                queryClient.invalidateQueries({ queryKey: ['analytics'] });
            }
        };

        socket.on('analytics:update', handleAnalyticsUpdate);

        return () => {
            socket.off('analytics:update', handleAnalyticsUpdate);
        };
    }, [user?.id, queryClient]);

    if (isLoading) return <div className="p-8 text-center">Loading analytics...</div>;

    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold text-gray-900">Income Analytics</h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="text-gray-500 text-sm font-medium">Total Revenue</h3>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                        ${stats?.totalRevenue?.toLocaleString()}
                    </p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="text-gray-500 text-sm font-medium">Success Score</h3>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                        {stats?.successScore || 0}%
                    </p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="text-gray-500 text-sm font-medium">Average Rating</h3>
                    <div className="flex items-center mt-2">
                        <p className="text-3xl font-bold text-gray-900 mr-2">
                            {stats?.averageRating?.toFixed(1) || '0.0'}
                        </p>
                        <span className="text-yellow-500 text-xl">★</span>
                        <span className="text-sm text-gray-500 ml-2">
                            ({stats?.totalReviews || 0} reviews)
                        </span>
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Monthly Earnings</h3>
                <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats?.graphData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="value" fill="#3B82F6" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Clients</h3>
                    <div className="space-y-4">
                        {stats?.topClients?.map((client: any, index: number) => (
                            <div key={index} className="flex justify-between items-center">
                                <span className="text-gray-700">{client.name}</span>
                                <span className="font-medium text-gray-900">
                                    ${client.total.toLocaleString()}
                                </span>
                            </div>
                        ))}
                        {!stats?.topClients?.length && (
                            <p className="text-gray-500">No data available</p>
                        )}
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Earnings by Project
                    </h3>
                    <div className="space-y-4">
                        {stats?.earningsByProject?.map((project: any) => (
                            <div key={project.id} className="flex justify-between items-center">
                                <span className="text-gray-700 truncate max-w-[200px]">
                                    {project.title}
                                </span>
                                <span className="font-medium text-gray-900">
                                    ${project.total.toLocaleString()}
                                </span>
                            </div>
                        ))}
                        {!stats?.earningsByProject?.length && (
                            <p className="text-gray-500">No data available</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Analytics;
