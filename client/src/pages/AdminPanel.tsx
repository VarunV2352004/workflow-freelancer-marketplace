import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useState } from 'react';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';
import { formatCurrency } from '../utils/currency';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const AdminPanel = () => {
    const user = useAuthStore((state) => state.user);
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState<'dashboard' | 'users' | 'disputes'>('dashboard');

    const { data: stats } = useQuery({
        queryKey: ['admin', 'stats'],
        queryFn: async () => {
            const { data } = await api.get('/admin/stats');
            return data;
        },
        enabled: user?.role === 'ADMIN',
    });

    const { data: users } = useQuery({
        queryKey: ['admin', 'users'],
        queryFn: async () => {
            const { data } = await api.get('/admin/users');
            return data;
        },
        enabled: user?.role === 'ADMIN',
    });

    const { data: disputes } = useQuery({
        queryKey: ['admin', 'disputes'],
        queryFn: async () => {
            const { data } = await api.get('/disputes');
            return data;
        },
        enabled: user?.role === 'ADMIN' && activeTab === 'disputes',
    });

    const roleMutation = useMutation({
        mutationFn: ({ userId, role }: { userId: string; role: string }) =>
            api.patch(`/admin/users/${userId}/role`, { role }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
        },
    });

    const blockMutation = useMutation({
        mutationFn: (userId: string) => api.patch(`/admin/users/${userId}/block`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
        },
    });

    const resolveDisputeMutation = useMutation({
        mutationFn: ({ id, status, resolution }: { id: string; status: string; resolution: string }) =>
            api.patch(`/disputes/${id}/resolve`, { status, resolution }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin', 'disputes'] });
        },
    });

    if (user?.role !== 'ADMIN') {
        return <div className="text-center text-gray-500">Admin access required.</div>;
    }

    const projectData = stats?.projectsByStatus.map((item: any) => ({
        name: item.status,
        value: item._count,
    })) || [];

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
                    <p className="text-gray-500">Monitor platform activity and manage users.</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant={activeTab === 'dashboard' ? 'primary' : 'outline'}
                        onClick={() => setActiveTab('dashboard')}
                    >
                        Dashboard
                    </Button>
                    <Button
                        variant={activeTab === 'users' ? 'primary' : 'outline'}
                        onClick={() => setActiveTab('users')}
                    >
                        Users
                    </Button>
                    <Button
                        variant={activeTab === 'disputes' ? 'primary' : 'outline'}
                        onClick={() => setActiveTab('disputes')}
                    >
                        Disputes
                    </Button>
                </div>
            </div>

            {activeTab === 'dashboard' && (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="card p-6">
                            <p className="text-sm text-gray-500">Users</p>
                            <p className="text-3xl font-bold">{stats?.users ?? 0}</p>
                        </div>
                        <div className="card p-6">
                            <p className="text-sm text-gray-500">Projects</p>
                            <p className="text-3xl font-bold">{stats?.projects ?? 0}</p>
                        </div>
                        <div className="card p-6">
                            <p className="text-sm text-gray-500">Total Volume</p>
                            <p className="text-3xl font-bold text-green-600">
                                ₹{formatCurrency(stats?.totalVolume)}
                            </p>
                        </div>
                        <div className="card p-6">
                            <p className="text-sm text-gray-500">Milestones</p>
                            <p className="text-3xl font-bold">{stats?.milestones ?? 0}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="bg-white rounded-xl shadow p-6 h-96">
                            <h2 className="text-xl font-semibold mb-4">Projects by Status</h2>
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={projectData}
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={80}
                                        fill="#8884d8"
                                        dataKey="value"
                                        label
                                    >
                                        {projectData.map((_: any, index: number) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="bg-white rounded-xl shadow p-6">
                            <h2 className="text-xl font-semibold mb-4">Recent Users</h2>
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead>
                                        <tr className="text-left text-gray-500">
                                            <th className="p-2">Name</th>
                                            <th className="p-2">Role</th>
                                            <th className="p-2">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {users?.slice(0, 5).map((u: any) => (
                                            <tr key={u.id} className="border-t">
                                                <td className="p-2">
                                                    <div>
                                                        <div className="font-medium">
                                                            {u.profile?.firstName} {u.profile?.lastName}
                                                        </div>
                                                        <div className="text-xs text-gray-500">{u.email}</div>
                                                    </div>
                                                </td>
                                                <td className="p-2">
                                                    <span
                                                        className={`px-2 py-1 rounded-full text-xs ${u.role === 'ADMIN'
                                                            ? 'bg-purple-100 text-purple-800'
                                                            : u.role === 'CLIENT'
                                                                ? 'bg-blue-100 text-blue-800'
                                                                : 'bg-green-100 text-green-800'
                                                            }`}
                                                    >
                                                        {u.role}
                                                    </span>
                                                </td>
                                                <td className="p-2">
                                                    <Button
                                                        size="sm"
                                                        variant={u.isBlocked ? 'primary' : 'outline'}
                                                        className={u.isBlocked ? 'bg-red-600 hover:bg-red-700' : 'text-red-600 border-red-200 hover:bg-red-50'}
                                                        onClick={() => blockMutation.mutate(u.id)}
                                                        disabled={blockMutation.isPending || u.id === user?.id}
                                                    >
                                                        {u.isBlocked ? 'Unblock' : 'Block'}
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'users' && (
                <div className="bg-white rounded-xl shadow p-6">
                    <h2 className="text-xl font-semibold mb-4">All Users Management</h2>
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead>
                                <tr className="text-left text-gray-500">
                                    <th className="p-2">Name</th>
                                    <th className="p-2">Email</th>
                                    <th className="p-2">Role</th>
                                    <th className="p-2">Status</th>
                                    <th className="p-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users?.map((u: any) => (
                                    <tr key={u.id} className="border-t">
                                        <td className="p-2">
                                            {u.profile?.firstName} {u.profile?.lastName}
                                        </td>
                                        <td className="p-2">{u.email}</td>
                                        <td className="p-2">{u.role}</td>
                                        <td className="p-2">
                                            {u.isBlocked ? (
                                                <span className="text-red-600 font-bold">Blocked</span>
                                            ) : (
                                                <span className="text-green-600">Active</span>
                                            )}
                                        </td>
                                        <td className="p-2">
                                            <div className="flex gap-2 items-center">
                                                <select
                                                    className="text-xs border rounded p-1"
                                                    value={u.role}
                                                    onChange={(e) =>
                                                        roleMutation.mutate({
                                                            userId: u.id,
                                                            role: e.target.value,
                                                        })
                                                    }
                                                    disabled={roleMutation.isPending || u.id === user?.id}
                                                >
                                                    <option value="CLIENT">Client</option>
                                                    <option value="FREELANCER">Freelancer</option>
                                                    <option value="ADMIN">Admin</option>
                                                </select>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="text-red-600 border-red-200 hover:bg-red-50"
                                                    onClick={() => blockMutation.mutate(u.id)}
                                                    disabled={blockMutation.isPending || u.id === user?.id}
                                                >
                                                    {u.isBlocked ? 'Unblock' : 'Block'}
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'disputes' && (
                <div className="bg-white rounded-xl shadow p-6">
                    <h2 className="text-xl font-semibold mb-4">Dispute Resolution</h2>
                    <div className="space-y-4">
                        {disputes?.map((dispute: any) => (
                            <div key={dispute.id} className="border rounded-lg p-4">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${dispute.status === 'OPEN' ? 'bg-yellow-100 text-yellow-800' :
                                            dispute.status === 'RESOLVED' ? 'bg-green-100 text-green-800' :
                                                'bg-gray-100 text-gray-800'
                                            }`}>
                                            {dispute.status}
                                        </span>
                                        <h3 className="font-semibold mt-2">{dispute.reason}</h3>
                                        <p className="text-sm text-gray-600">{dispute.description}</p>
                                    </div>
                                    <div className="text-right text-xs text-gray-500">
                                        <p>Reporter: {dispute.reporter.email}</p>
                                        {dispute.project && <p>Project: {dispute.project.title}</p>}
                                        <p>{new Date(dispute.createdAt).toLocaleDateString()}</p>
                                    </div>
                                </div>

                                {dispute.status === 'OPEN' && (
                                    <div className="mt-4 flex gap-2">
                                        <Button
                                            size="sm"
                                            variant="primary"
                                            onClick={() => {
                                                const resolution = prompt('Enter resolution details:');
                                                if (resolution) {
                                                    resolveDisputeMutation.mutate({
                                                        id: dispute.id,
                                                        status: 'RESOLVED',
                                                        resolution,
                                                    });
                                                }
                                            }}
                                        >
                                            Resolve
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                if (confirm('Dismiss this dispute?')) {
                                                    resolveDisputeMutation.mutate({
                                                        id: dispute.id,
                                                        status: 'DISMISSED',
                                                        resolution: 'Dismissed by admin',
                                                    });
                                                }
                                            }}
                                        >
                                            Dismiss
                                        </Button>
                                    </div>
                                )}
                                {dispute.resolution && (
                                    <div className="mt-2 p-2 bg-gray-50 rounded text-sm">
                                        <strong>Resolution:</strong> {dispute.resolution}
                                    </div>
                                )}
                            </div>
                        ))}
                        {disputes?.length === 0 && (
                            <p className="text-center text-gray-500">No disputes found.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPanel;
