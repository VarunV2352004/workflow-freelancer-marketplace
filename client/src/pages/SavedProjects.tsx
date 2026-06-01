
import { useState, useEffect } from 'react';
import api from '../api/axios';
import ProjectCard from '../components/ProjectCard';

interface Project {
    id: string;
    title: string;
    description: string;
    budget: string;
    skillsRequired: string[];
    deadline: string;
    client: {
        id: string;
        email: string;
        profile?: {
            firstName?: string;
            lastName?: string;
            companyName?: string;
        };
    };
    createdAt: string;
}

interface SavedProject {
    id: string;
    projectId: string;
    project: Project;
}

export default function SavedProjects() {
    const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchSavedProjects = async () => {
            try {
                const { data } = await api.get('/saved-projects');
                setSavedProjects(data);
            } catch (err) {
                setError('Failed to load saved projects');
            } finally {
                setLoading(false);
            }
        };
        fetchSavedProjects();
    }, []);

    if (loading) return <div className="p-8 text-center">Loading saved projects...</div>;
    if (error) return <div className="p-8 text-center text-red-500">{error}</div>;

    return (
        <div className="max-w-5xl mx-auto p-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-6">Saved Projects</h1>

            {savedProjects.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl shadow-sm">
                    <p className="text-gray-500">You haven't saved any projects yet.</p>
                </div>
            ) : (
                <div className="grid gap-6">
                    {savedProjects.map((item) => (
                        <ProjectCard key={item.projectId} project={item.project} />
                    ))}
                </div>
            )}
        </div>
    );
}
