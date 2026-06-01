import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Filter, X } from 'lucide-react';

const SearchResults = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const query = searchParams.get('q') || '';

    // Filter states
    const [minBudget, setMinBudget] = useState(searchParams.get('minBudget') || '');
    const [maxBudget, setMaxBudget] = useState(searchParams.get('maxBudget') || '');
    const [skills, setSkills] = useState(searchParams.get('skills') || '');
    const [showFilters, setShowFilters] = useState(false);

    // Update URL params when filters change (debounced or on apply)
    const applyFilters = () => {
        const params = new URLSearchParams(searchParams);
        if (minBudget) params.set('minBudget', minBudget); else params.delete('minBudget');
        if (maxBudget) params.set('maxBudget', maxBudget); else params.delete('maxBudget');
        if (skills) params.set('skills', skills); else params.delete('skills');
        setSearchParams(params);
        setShowFilters(false); // Close mobile filter on apply
    };

    const { data, isLoading, refetch } = useQuery({
        queryKey: ['search', query, minBudget, maxBudget, skills],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (query) params.append('q', query);
            if (minBudget) params.append('minBudget', minBudget);
            if (maxBudget) params.append('maxBudget', maxBudget);
            if (skills) params.append('skills', skills);

            // Default to OPEN status is handled by backend now, but we can be explicit if needed
            // params.append('status', 'OPEN'); 

            const { data } = await api.get(`/search?${params.toString()}`);
            return data;
        },
    });

    // Sync local state with URL params if they change externally
    useEffect(() => {
        setMinBudget(searchParams.get('minBudget') || '');
        setMaxBudget(searchParams.get('maxBudget') || '');
        setSkills(searchParams.get('skills') || '');
    }, [searchParams]);

    if (isLoading) return <div className="p-8 text-center text-gray-500">Searching...</div>;

    const projects = data?.projects || [];
    const freelancers = data?.freelancers || [];

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
                                    placeholder="e.g. React, Node (comma separated)"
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
                        </div>
                    </div>
                </aside>

                {/* Results Area */}
                <div className="flex-1 space-y-8">
                    <h1 className="text-3xl font-bold text-gray-900">
                        {query ? (
                            <>Search Results for "<span className="text-blue-600">{query}</span>"</>
                        ) : (
                            'Browse Projects'
                        )}
                    </h1>

                    <section>
                        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                            Projects
                            <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                                {projects.length}
                            </span>
                        </h2>
                        {projects.length === 0 ? (
                            <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                                <p className="text-gray-500">No active projects found matching your criteria.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {projects.map((project: any) => (
                                    <Link
                                        key={project.id}
                                        to={`/projects/${project.id}`}
                                        className="card p-6 hover:border-blue-500 transition-all hover:shadow-md block bg-white border border-gray-200 rounded-xl"
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className="font-bold text-lg text-gray-900 line-clamp-1">{project.title}</h3>
                                            <span className="font-bold text-green-600 bg-green-50 px-2 py-1 rounded text-sm whitespace-nowrap">
                                                ₹{Number(project.budget).toLocaleString()}
                                            </span>
                                        </div>
                                        <p className="text-gray-600 text-sm line-clamp-2 mb-4 h-10">
                                            {project.description}
                                        </p>
                                        <div className="flex flex-wrap gap-2 mb-4">
                                            {project.tags.slice(0, 3).map((tag: string) => (
                                                <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                        <div className="flex justify-between items-center text-xs text-gray-500 pt-4 border-t border-gray-100">
                                            <span>Posted {new Date(project.createdAt).toLocaleDateString()}</span>
                                            <span>by {project.client?.profile?.firstName || 'Client'}</span>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                            Freelancers
                            <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                                {freelancers.length}
                            </span>
                        </h2>
                        {freelancers.length === 0 ? (
                            <p className="text-gray-500 italic">No freelancers found.</p>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {freelancers.map((freelancer: any) => (
                                    <div key={freelancer.id} className="card p-6 bg-white border border-gray-200 rounded-xl">
                                        <div className="flex items-center gap-4 mb-4">
                                            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xl">
                                                {freelancer.profile?.firstName?.[0] || freelancer.email[0].toUpperCase()}
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-gray-900">
                                                    {freelancer.profile?.firstName} {freelancer.profile?.lastName}
                                                </h3>
                                                <p className="text-sm text-gray-500">{freelancer.profile?.title || 'Freelancer'}</p>
                                            </div>
                                        </div>
                                        <p className="text-gray-600 text-sm line-clamp-2 mb-4">
                                            {freelancer.profile?.bio || 'No bio available.'}
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                            {freelancer.profile?.skills?.slice(0, 3).map((skill: string) => (
                                                <span
                                                    key={skill}
                                                    className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
};

export default SearchResults;
