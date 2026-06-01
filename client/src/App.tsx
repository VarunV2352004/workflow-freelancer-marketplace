import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ProjectList from './pages/ProjectList';
import ProjectDetails from './pages/ProjectDetails';
import CreateProject from './pages/CreateProject';
import MyProjects from './pages/MyProjects';
import Chat from './pages/Chat';
import LandingPage from './pages/LandingPage';
import Layout from './components/Layout';
import MyProposals from './pages/MyProposals';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';
import ClientAnalytics from './pages/ClientAnalytics';
import FreelancerAnalytics from './pages/FreelancerAnalytics';
import Transactions from './pages/Transactions';
import SearchResults from './pages/SearchResults';
import PublicProfile from './pages/PublicProfile';
import SavedProjects from './pages/SavedProjects';
import Messages from './pages/Messages';
import ProposalDetail from './pages/ProposalDetail';
import RecommendedProjects from './pages/RecommendedProjects';
import Notifications from './pages/Notifications';

const NotFound = () => <div className="p-4">404 Not Found</div>;

const ProtectedRoute = ({ children, roles }: { children: React.ReactNode, roles?: string[] }) => {
    const { user, token } = useAuthStore();

    if (!token) {
        return <Navigate to="/login" />;
    }

    if (roles && user && !roles.includes(user.role)) {
        return <Navigate to="/" />;
    }

    return <>{children}</>;
};

function App() {
    const { fetchCurrentUser } = useAuthStore();

    React.useEffect(() => {
        fetchCurrentUser();
    }, [fetchCurrentUser]);

    return (
        <Router>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route path="/" element={<LandingPage />} />

                <Route path="/" element={
                    <ProtectedRoute>
                        <Layout />
                    </ProtectedRoute>
                }>
                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="projects" element={<ProjectList />} />
                    <Route path="projects/my" element={<MyProjects />} />
                    <Route path="projects/new" element={<CreateProject />} />
                    <Route path="projects/:id" element={<ProjectDetails />} />
                    <Route path="saved-projects" element={<SavedProjects />} />
                    <Route path="chat/:projectId" element={<Chat />} />
                    <Route path="messages" element={<Messages />} />
                    <Route path="notifications" element={<Notifications />} />
                    <Route
                        path="proposals/my"
                        element={
                            <ProtectedRoute roles={['FREELANCER', 'ADMIN']}>
                                <MyProposals />
                            </ProtectedRoute>
                        }
                    />
                    <Route path="proposals/:id" element={<ProposalDetail />} />
                    <Route
                        path="recommendations"
                        element={
                            <ProtectedRoute roles={['FREELANCER']}>
                                <RecommendedProjects />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="analytics"
                        element={
                            <ProtectedRoute roles={['FREELANCER']}>
                                <FreelancerAnalytics />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="client-analytics"
                        element={
                            <ProtectedRoute roles={['CLIENT']}>
                                <ClientAnalytics />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="transactions"
                        element={
                            <ProtectedRoute>
                                <Transactions />
                            </ProtectedRoute>
                        }
                    />
                    <Route path="profile" element={<Profile />} />
                    <Route path="profile/:id" element={<PublicProfile />} />
                    <Route
                        path="admin"
                        element={
                            <ProtectedRoute roles={['ADMIN']}>
                                <AdminPanel />
                            </ProtectedRoute>
                        }
                    />
                    <Route path="search" element={<SearchResults />} />
                </Route>

                <Route path="*" element={<NotFound />} />
            </Routes>
        </Router>
    );
}

export default App;
