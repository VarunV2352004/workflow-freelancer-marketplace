import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, X } from 'lucide-react';
import axios from '../api/axios';
import { useAuthStore } from '../store/authStore';

interface RecommendedProject {
    id: string;
    title: string;
    description: string;
    budget: number;
    skillsRequired: string[];
    matchScore: number;
    matchedSkills: string[];
    client: {
        profile: {
            firstName: string;
            lastName: string;
        };
    };
    createdAt: string;
}

export default function RecommendedProjects() {
    const { user } = useAuthStore();
    const [searchParams, setSearchParams] = useSearchParams();

    // State for filters
    const [minBudget, setMinBudget] = useState(searchParams.get('minBudget') || '');
    const [maxBudget, setMaxBudget] = useState(searchParams.get('maxBudget') || '');
    const [skills, setSkills] = useState(searchParams.get('skills') || '');
    const [showFilters, setShowFilters] = useState(false);

    // Update URL params when filters change
    const applyFilters = () => {
        const params = new URLSearchParams(searchParams);
        if (minBudget) params.set('minBudget', minBudget); else params.delete('minBudget');
        if (maxBudget) params.set('maxBudget', maxBudget); else params.delete('maxBudget');
        if (skills) params.set('skills', skills); else params.delete('skills');
        setSearchParams(params);
        setShowFilters(false);
    };

    const { data, isLoading } = useQuery({
        queryKey: ['recommendations', 'projects', minBudget, maxBudget, skills],
        queryFn: async () => {
            const params = new URLSearchParams();
            params.append('limit', '20');
            if (minBudget) params.append('minBudget', minBudget);
            if (maxBudget) params.append('maxBudget', maxBudget);
            if (skills) params.append('skills', skills);

            const res = await axios.get(`/recommendations/projects?${params.toString()}`);
            return res.data.recommendations as RecommendedProject[];
        },
        enabled: user?.role === 'FREELANCER',
    });

    // Sync local state with URL params
    useEffect(() => {
        setMinBudget(searchParams.get('minBudget') || '');
        setMaxBudget(searchParams.get('maxBudget') || '');
        setSkills(searchParams.get('skills') || '');
    }, [searchParams]);

    if (isLoading) return <div className="p-8">Loading recommendations...</div>;

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900">Recommended for You</h1>
                <p className="text-gray-600">Projects that match your skills and experience</p>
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

                            {(minBudget || maxBudget || skills) && (
                                <button
                                    onClick={() => {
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
                    {!data || data.length === 0 ? (
                        <div className="text-center py-16 bg-white rounded-xl border-2 border-dashed border-gray-200">
                            <div className="max-w-md mx-auto px-4">
                                <p className="text-gray-500 text-lg mb-4">
                                    No recommendations available matching your criteria.
                                </p>
                                {(!minBudget && !maxBudget && !skills) && (
                                    <p className="text-gray-500 mb-6">
                                        Complete your profile with skills to get personalized project recommendations!
                                    </p>
                                )}

                                <div className="flex justify-center gap-4">
                                    {(minBudget || maxBudget || skills) ? (
                                        <button
                                            onClick={() => {
                                                setMinBudget('');
                                                setMaxBudget('');
                                                setSkills('');
                                                setSearchParams({});
                                            }}
                                            className="px-4 py-2 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition-colors"
                                        >
                                            Clear Filters
                                        </button>
                                    ) : (
                                        <Link
                                            to="/profile"
                                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                                        >
                                            Update Profile
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="grid gap-6">
                            {data.map((project) => (
                                <div key={project.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex-1">
                                            <Link
                                                to={`/projects/${project.id}`}
                                                className="text-xl font-bold text-gray-900 hover:text-blue-600 transition-colors"
                                            >
                                                {project.title}
                                            </Link>
                                            <p className="text-sm text-gray-500 mt-1">
                                                Posted by {project.client.profile.firstName} {project.client.profile.lastName}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <div className="flex items-center gap-2 justify-end mb-1">
                                                <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">
                                                    {project.matchScore}% Match
                                                </span>
                                            </div>
                                            <div className="text-lg font-bold text-gray-900">₹{project.budget.toLocaleString()}</div>
                                        </div>
                                    </div>

                                    <p className="text-gray-600 mb-4 line-clamp-2">{project.description}</p>

                                    <div className="flex flex-wrap gap-2 mb-4">
                                        {project.skillsRequired.map((skill, idx) => {
                                            const isMatched = project.matchedSkills.includes(skill);
                                            return (
                                                <span
                                                    key={idx}
                                                    className={`px-3 py-1 rounded-full text-xs font-medium ${isMatched
                                                        ? 'bg-blue-50 text-blue-700 border border-blue-100'
                                                        : 'bg-gray-100 text-gray-600 border border-gray-200'
                                                        }`}
                                                >
                                                    {skill}
                                                    {isMatched && ' ✓'}
                                                </span>
                                            );
                                        })}
                                    </div>

                                    {project.matchedSkills.length > 0 && (
                                        <div className="text-sm text-gray-600 bg-gray-50 px-4 py-3 rounded-md mb-4 border border-gray-100">
                                            <span className="font-medium text-gray-900">Matched Skills:</span>{' '}
                                            {project.matchedSkills.join(', ')}
                                        </div>
                                    )}

                                    <div className="flex gap-3 pt-4 border-t border-gray-100">
                                        <Link
                                            to={`/projects/${project.id}`}
                                            className="flex-1 text-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
                                        >
                                            View Details
                                        </Link>
                                        <Link
                                            to={`/projects/${project.id}`}
                                            className="flex-1 text-center px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors font-medium"
                                        >
                                            Submit Proposal
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
