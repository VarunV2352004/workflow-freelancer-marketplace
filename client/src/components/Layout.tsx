import { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Button } from './ui/Button';
import api from '../api/axios';
import { io } from 'socket.io-client';
import { Moon, Sun, Bell } from 'lucide-react';

const Layout = () => {
    const { user, token, logout } = useAuthStore();
    const navigate = useNavigate();
    const location = useLocation();
    const [unreadCount, setUnreadCount] = useState(0);
    const [notificationCount, setNotificationCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);
    const [darkMode, setDarkMode] = useState(() => {
        const saved = localStorage.getItem('darkMode');
        // Default to light mode (false) if no preference is saved
        return saved ? JSON.parse(saved) : false;
    });

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const fetchUnread = async () => {
        try {
            const { data } = await api.get('/messages/unread/count');
            setUnreadCount(data.count || 0);
        } catch {
            setUnreadCount(0);
        }
    };

    const fetchNotifications = async () => {
        try {
            const { data } = await api.get('/notifications/unread/count');
            setNotificationCount(data.count || 0);
        } catch {
            setNotificationCount(0);
        }
    };

    useEffect(() => {
        if (user && token) {
            fetchUnread();
            fetchNotifications();

            const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001', {
                auth: { token }
            });

            socket.on('unread:update', () => {
                fetchUnread();
            });

            socket.on('notification', () => {
                fetchNotifications();
            });

            return () => {
                socket.disconnect();
            };
        }
    }, [user, token]);

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('darkMode', JSON.stringify(darkMode));
    }, [darkMode]);

    const isActive = (path: string) => location.pathname === path;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center gap-8">
                            <Link to="/dashboard" className="flex-shrink-0 flex items-center">
                                <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">FreelanceHub</span>
                            </Link>
                            <div className="hidden sm:flex sm:space-x-4">
                                <Link
                                    to="/dashboard"
                                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/dashboard') ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                >
                                    Dashboard
                                </Link>
                                <Link
                                    to="/projects"
                                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/projects') ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                >
                                    Browse Projects
                                </Link>
                                {user?.role === 'CLIENT' && (
                                    <Link
                                        to="/projects/my"
                                        className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/projects/my') ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                    >
                                        My Projects
                                    </Link>
                                )}
                                {user?.role === 'FREELANCER' && (
                                    <>
                                        <Link
                                            to="/proposals/my"
                                            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/proposals/my') ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                        >
                                            My Proposals
                                        </Link>
                                        <Link
                                            to="/recommendations"
                                            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/recommendations') ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                        >
                                            Recommended
                                        </Link>
                                    </>
                                )}
                                <Link
                                    to="/saved-projects"
                                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/saved-projects') ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                >
                                    Saved
                                </Link>
                                <Link
                                    to="/transactions"
                                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/transactions') ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                >
                                    Transactions
                                </Link>
                                {user?.role === 'FREELANCER' && (
                                    <Link
                                        to="/analytics"
                                        className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/analytics') ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                    >
                                        Analytics
                                    </Link>
                                )}
                                {user?.role === 'CLIENT' && (
                                    <Link
                                        to="/client-analytics"
                                        className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/client-analytics') ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                    >
                                        Analytics
                                    </Link>
                                )}
                                <Link
                                    to="/messages"
                                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/messages') ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                >
                                    Messages
                                    {unreadCount > 0 && (
                                        <span className="ml-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm animate-pulse">
                                            {unreadCount}
                                        </span>
                                    )}
                                </Link>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <Link
                                to="/notifications"
                                className="relative p-2 rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                aria-label="Notifications"
                            >
                                <Bell className="w-5 h-5" />
                                {notificationCount > 0 && (
                                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm animate-pulse min-w-[18px] text-center">
                                        {notificationCount > 99 ? '99+' : notificationCount}
                                    </span>
                                )}
                            </Link>
                            <button
                                onClick={() => setDarkMode(!darkMode)}
                                className="p-2 rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                aria-label="Toggle dark mode"
                            >
                                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                            </button>
                            <Link to="/profile" className="hidden md:flex flex-col items-end hover:opacity-80 transition-opacity cursor-pointer">
                                <span className="text-sm font-medium text-gray-900 dark:text-white">
                                    {user?.profile?.firstName} {user?.profile?.lastName}
                                </span>
                                <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">{user?.role?.toLowerCase()}</span>
                            </Link>
                            <Button variant="outline" size="sm" onClick={handleLogout}>
                                Sign out
                            </Button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <Outlet />
            </main>
        </div>
    );
};

export default Layout;
