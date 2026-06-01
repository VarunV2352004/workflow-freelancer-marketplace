import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import api from '../api/axios';

export type Role = 'CLIENT' | 'FREELANCER' | 'ADMIN';

export interface User {
    id: string;
    email: string;
    role: Role;
    profile?: {
        firstName?: string;
        lastName?: string;
        avatarUrl?: string;
    } | null;
}

interface AuthState {
    user: User | null;
    token: string | null;
    isLoading: boolean;
    setAuth: (user: User, token: string) => void;
    logout: () => void;
    fetchCurrentUser: () => Promise<void>;
}

export const useAuthStore = create(
    persist<AuthState>(
        (set, get) => ({
            user: null,
            token: null,
            isLoading: false,
            setAuth: (user, token) => {
                localStorage.setItem('token', token);
                set({ user, token });
            },
            fetchCurrentUser: async () => {
                if (!get().token) return;
                try {
                    set({ isLoading: true });
                    const { data } = await api.get('/auth/me');
                    set({ user: data.user });
                } catch (_error) {
                    localStorage.removeItem('token');
                    set({ user: null, token: null });
                } finally {
                    set({ isLoading: false });
                }
            },
            logout: () => {
                localStorage.removeItem('token');
                set({ user: null, token: null });
            },
        }),
        {
            name: 'auth-store',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({ user: state.user, token: state.token } as unknown as AuthState),
        }
    )
);
