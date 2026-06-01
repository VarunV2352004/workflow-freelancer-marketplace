import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Plus, Filter, X } from 'lucide-react';
import api from '../api/axios';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuthStore } from '../store/authStore';
import ProjectCard from '../components/ProjectCard';
import { ProjectCardSkeleton } from '../components/Skeleton';

interface Project {
    id: string;
    title: string;
    description: string;
    budget: number;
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
}

const ProjectList = () => {
    const { user } = useAuthStore();
    const [searchParams, setSearchParams] = useSearchParams();

    // State for filters
    const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
    const [minBudget, setMinBudget] = useState(searchParams.get('minBudget') || '');
    const [maxBudget, setMaxBudget] = useState(searchParams.get('maxBudget') || '');
    const [skills, setSkills] = useState(searchParams.get('skills') || '');
    const [showFilters, setShowFilters] = useState(false);

    // Update URL params when filters change
    const applyFilters = () => {
        const params = new URLSearchParams(searchParams);
        if (searchTerm) params.set('search', searchTerm); else params.delete('search');
        if (minBudget) params.set('minBudget', minBudget); else params.delete('minBudget');
        if (maxBudget) params.set('maxBudget', maxBudget); else params.delete('maxBudget');
        if (skills) params.set('skills', skills); else params.delete('skills');
        setSearchParams(params);
        setShowFilters(false);
    };

    const { data: projects = [], isLoading } = useQuery<Project[]>({
        queryKey: ['projects', searchTerm, minBudget, maxBudget, skills],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (searchTerm) params.append('search', searchTerm);
            if (minBudget) params.append('minBudget', minBudget);
            if (maxBudget) params.append('maxBudget', maxBudget);
            if (skills) params.append('skills', skills);

            // Default to OPEN status is handled by backend
            // params.append('status', 'OPEN');

            const { data } = await api.get(`/projects?${params.toString()}`);
            return data;
        },
    });

    // Sync local state with URL params
    useEffect(() => {
        setSearchTerm(searchParams.get('search') || '');
        setMinBudget(searchParams.get('minBudget') || '');
        setMaxBudget(searchParams.get('maxBudget') || '');
        setSkills(searchParams.get('skills') || '');
    }, [searchParams]);

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Browse Projects</h1>
                    <p className="text-muted-foreground mt-1">Find the perfect job for your skills</p>
                </div>
                {user?.role === 'CLIENT' && (
                    <Link to="/projects/new">
                        <Button className="btn-primary flex items-center gap-2">
                            <Plus className="w-4 h-4" />
                            Post a Project
                        </Button>
                    </Link>
                )}
            </div>

            <div className="flex flex-col md:flex-row gap-8">
                {/* Mobile Filter Toggle */}
                <button
                    className="md:hidden flex items-center gap-2 text-gray-600 mb-4"
                    onClick={() => setShowFilters(!showFilters)}
                >
                    <Filter size={20} /> Filters
                </button>

                {/* Filters Sidebar */}
                <aside className={`w-full md:w-64 flex-shrink-0 ${showFilters ? 'block' : 'hidden md:block'}`}>
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 sticky top-24">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="font-bold text-lg">Filters</h2>
                            <button onClick={() => setShowFilters(false)} className="md:hidden text-gray-400">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-6">
                            {/* Search Input in Sidebar for Mobile/Desktop consistency */}
                            <div>
                                <h3 className="font-medium mb-3 text-sm uppercase text-gray-500 tracking-wider">Search</h3>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Title or keyword..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-9 text-sm"
                                    />
                                </div>
                            </div>

                            {/* Budget Filter */}
                            <div>
                                <h3 className="font-medium mb-3 text-sm uppercase text-gray-500 tracking-wider">Budget (₹)</h3>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        placeholder="Min"
                                        value={minBudget}
                                        onChange={(e) => setMinBudget(e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md text-sm"
                                    />
                                    <span className="text-gray-400">-</span>
                                    <input
                                        type="number"
                                        placeholder="Max"
                                        value={maxBudget}
                                        onChange={(e) => setMaxBudget(e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md text-sm"
                                    />
                                </div>
                            </div>

                            {/* Skills Filter */}
                            <div>
                                <h3 className="font-medium mb-3 text-sm uppercase text-gray-500 tracking-wider">Skills</h3>
                                <input
                                    type="text"
                                    placeholder="e.g. React, Node"
                                    value={skills}
                                    onChange={(e) => setSkills(e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md text-sm"
                                />
                            </div>

                            <button
                                onClick={applyFilters}
                                className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition-colors"
                            >
                                Apply Filters
                            </button>

                            {(searchTerm || minBudget || maxBudget || skills) && (
                                <button
                                    onClick={() => {
                                        setSearchTerm('');
                                        setMinBudget('');
                                        setMaxBudget('');
                                        setSkills('');
                                        setSearchParams({});
                                    }}
                                    className="w-full text-gray-500 text-sm hover:text-gray-700"
                                >
                                    Clear All
                                </button>
                            )}
                        </div>
                    </div>
                </aside>

                {/* Results Area */}
                <div className="flex-1">
                    {isLoading ? (
                        <div className="grid gap-6">
                            {Array.from({ length: 6 }).map((_, index) => (
                                <ProjectCardSkeleton key={index} />
                            ))}
                        </div>
                    ) : (
                        <div className="grid gap-6">
                            {projects.map((project) => (
                                <ProjectCard key={project.id} project={project} />
                            ))}

                            {projects.length === 0 && (
                                <div className="text-center py-16 card border-dashed">
                                    <p className="text-muted-foreground text-lg">No projects found matching your criteria.</p>
                                    <Button variant="outline" className="mt-4" onClick={() => {
                                        setSearchTerm('');
                                        setMinBudget('');
                                        setMaxBudget('');
                                        setSkills('');
                                        setSearchParams({});
                                    }}>
                                        Clear Filters
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ProjectList;
