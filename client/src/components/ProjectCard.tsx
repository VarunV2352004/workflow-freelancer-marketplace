
import { Link } from 'react-router-dom';
import { DollarSign, Bookmark } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useState } from 'react';
import api from '../api/axios';

interface ProjectCardProps {
    project: {
        id: string;
        title: string;
        description: string;
        budget: number | string;
        tags: string[];
        client: {
            email: string;
            profile: {
                firstName: string;
                lastName: string;
                companyName: string | null;
            } | null;
        };
        createdAt: string;
    };
}

export default function ProjectCard({ project }: ProjectCardProps) {
    const { user } = useAuthStore();
    const [isSaved, setIsSaved] = useState(false);

    // Check if saved on mount (optional, for now we assume false or need a way to check)
    // In a real app, we might fetch this or pass it as a prop if the parent knows.
    // For now, let's just allow toggling.

    const toggleSave = async (e: React.MouseEvent) => {
        e.preventDefault(); // Prevent navigation
        e.stopPropagation();
        try {
            const { data } = await api.post('/saved-projects/toggle', { projectId: project.id });
            setIsSaved(data.saved);
        } catch (error) {
            console.error('Failed to toggle save', error);
        }
    };

    return (
        <div className="card p-6 group cursor-pointer transition-all hover:border-primary/50">
            <div className="flex justify-between items-start">
                <div className="space-y-2 flex-1">
                    <Link
                        to={`/projects/${project.id}`}
                        className="text-xl font-bold text-foreground group-hover:text-primary transition-colors"
                    >
                        {project.title}
                    </Link>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">
                            {project.client.profile?.companyName ||
                                project.client.profile?.firstName ||
                                'Unknown Client'}
                        </span>
                        <span>•</span>
                        <span>{new Date(project.createdAt).toLocaleDateString()}</span>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="text-lg font-bold text-primary bg-primary/10 dark:bg-primary/20 px-3 py-1 rounded-lg flex items-center">
                        ₹{project.budget}
                    </div>
                    {user?.role === 'FREELANCER' && (
                        <button
                            onClick={toggleSave}
                            className={`p-2 rounded-full hover:bg-muted transition-colors ${isSaved ? 'text-yellow-500' : 'text-muted-foreground'}`}
                            title={isSaved ? "Unsave Project" : "Save Project"}
                        >
                            <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                    )}
                </div>
            </div>
            <p className="mt-4 text-muted-foreground line-clamp-2 leading-relaxed">
                {project.description}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
                {project.tags && project.tags.map((tag, index) => (
                    <span
                        key={index}
                        className="badge badge-default"
                    >
                        {tag}
                    </span>
                ))}
            </div>
        </div>
    );
}
