import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './index.css';
import { useAuthStore } from './store/authStore';
import { ThemeProvider } from './contexts/ThemeProvider';

const queryClient = new QueryClient();

const Bootstrap: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser);

    useEffect(() => {
        fetchCurrentUser();
    }, [fetchCurrentUser]);

    return <>{children}</>;
};

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <QueryClientProvider client={queryClient}>
            <ThemeProvider>
                <Bootstrap>
                    <App />
                </Bootstrap>
            </ThemeProvider>
        </QueryClientProvider>
    </React.StrictMode>
);
