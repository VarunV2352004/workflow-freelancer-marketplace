import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { motion } from 'framer-motion';
import { Bell, BellOff } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

const Notifications = () => {
    const { data: notifications, isLoading } = useQuery({
        queryKey: ['notifications'],
        queryFn: async () => {
            const { data } = await api.get('/notifications');
            return data;
        },
    });

    const markAsRead = async (id: string) => {
        try {
            await api.put(`/notifications/${id}/read`);
        } catch (error) {
            console.error('Failed to mark notification as read', error);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-gray-500 dark:text-gray-400">Loading notifications...</div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Notifications</h1>
                <p className="text-gray-500 dark:text-gray-400">Stay updated with your project activities</p>
            </div>

            <div className="space-y-3">
                {notifications && notifications.length > 0 ? (
                    notifications.map((notification: any, index: number) => (
                        <motion.div
                            key={notification.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                        >
                            <Link
                                to={notification.link || '#'}
                                onClick={() => markAsRead(notification.id)}
                            >
                                <Card className={`transition-all duration-300 cursor-pointer ${!notification.isRead
                                        ? 'border-l-4 border-l-blue-500 bg-blue-50 dark:bg-blue-950/30 shadow-md'
                                        : 'border-l-4 border-l-transparent hover:shadow-md'
                                    }`}>
                                    <CardContent className="p-4 flex items-start gap-4">
                                        <div className={`p-2 rounded-full ${!notification.isRead
                                                ? 'bg-blue-100 dark:bg-blue-900/50'
                                                : 'bg-gray-100 dark:bg-gray-800'
                                            }`}>
                                            {!notification.isRead ? (
                                                <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                            ) : (
                                                <BellOff className="w-5 h-5 text-gray-400" />
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-start justify-between gap-4">
                                                <div>
                                                    <p className={`text-sm ${!notification.isRead
                                                            ? 'font-semibold text-gray-900 dark:text-white'
                                                            : 'text-gray-700 dark:text-gray-300'
                                                        }`}>
                                                        {notification.content}
                                                    </p>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                        {new Date(notification.createdAt).toLocaleString()}
                                                    </p>
                                                </div>
                                                <Badge variant={notification.type === 'MESSAGE' ? 'default' : 'secondary'}>
                                                    {notification.type}
                                                </Badge>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        </motion.div>
                    ))
                ) : (
                    <div className="text-center py-12">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
                            <BellOff className="w-8 h-8 text-gray-400" />
                        </div>
                        <p className="text-gray-500 dark:text-gray-400 text-lg">No notifications yet</p>
                        <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">
                            You'll be notified about project updates and messages here
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Notifications;
