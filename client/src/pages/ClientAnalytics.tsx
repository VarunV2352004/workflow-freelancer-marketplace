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
    PieChart,
    Pie,
    Cell,
    Legend,
} from 'recharts';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001');

const ClientAnalytics = () => {
    const queryClient = useQueryClient();
    const { user } = useAuthStore();

    const { data: stats, isLoading } = useQuery({
        queryKey: ['client-analytics'],
        queryFn: async () => {
            const { data } = await api.get('/analytics/client');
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
                queryClient.invalidateQueries({ queryKey: ['client-analytics'] });
            }
        };

        socket.on('analytics:update', handleAnalyticsUpdate);

        return () => {
            socket.off('analytics:update', handleAnalyticsUpdate);
        };
    }, [user?.id, queryClient]);

    if (isLoading) return <div className="p-8 text-center text-gray-500">Loading analytics...</div>;

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <h1 className="text-3xl font-bold text-gray-900">Client Analytics</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="card p-6">
                    <p className="text-sm text-gray-500">Total Spent</p>
                    <p className="text-3xl font-bold text-blue-600">₹{stats?.totalSpent?.toFixed(2)}</p>
                </div>
                <div className="card p-6">
                    <p className="text-sm text-gray-500">Active Projects</p>
                    <p className="text-3xl font-bold text-green-600">{stats?.activeProjectsCount}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white rounded-xl shadow p-6 h-96">
                    <h2 className="text-xl font-semibold mb-4">Monthly Spending</h2>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats?.graphData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="value" fill="#3b82f6" name="Spent (₹)" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                <div className="bg-white rounded-xl shadow p-6 h-96">
                    <h2 className="text-xl font-semibold mb-4">Projects by Status</h2>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={stats?.projectStatusData}
                                cx="50%"
                                cy="50%"
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                                label
                            >
                                {stats?.projectStatusData?.map((_: any, index: number) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default ClientAnalytics;
