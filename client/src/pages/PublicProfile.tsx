
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import { User, Briefcase, MapPin, DollarSign, Mail } from 'lucide-react';

interface PublicProfileData {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    bio: string;
    skills: string[];
    portfolio: string[];
    companyName?: string;
    avatarUrl?: string;
    hourlyRate?: number;
    location?: string;
    completedProjects: {
        id: string;
        title: string;
        description: string;
        createdAt: string;
    }[];
    user?: {
        reviewsReceived?: {
            id: string;
            rating: number;
            comment: string;
            createdAt: string;
            reviewer: {
                profile: {
                    firstName: string;
                    lastName: string;
                    companyName?: string;
                };
            };
            project: {
                title: string;
            };
        }[];
    };
}

export default function PublicProfile() {
    const { id } = useParams();
    const [profile, setProfile] = useState<PublicProfileData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const { data } = await api.get(`/profile/${id}`);
                setProfile(data);
            } catch (err) {
                setError('Failed to load profile');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [id]);

    if (loading) return <div className="p-8 text-center">Loading profile...</div>;
    if (error || !profile) return <div className="p-8 text-center text-red-500">{error || 'Profile not found'}</div>;

    return (
        <div className="max-w-4xl mx-auto p-6 space-y-8">
            {/* Header Section */}
            <div className="bg-white rounded-xl shadow-sm p-8 flex flex-col md:flex-row items-start gap-8">
                <div className="w-32 h-32 rounded-full bg-gray-200 flex-shrink-0 overflow-hidden">
                    {profile.avatarUrl ? (
                        <img src={profile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-indigo-100 text-indigo-600 text-4xl font-bold">
                            {profile.firstName?.[0]}
                        </div>
                    )}
                </div>

                <div className="flex-1 space-y-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">
                            {profile.firstName} {profile.lastName}
                        </h1>
                        {profile.companyName && (
                            <p className="text-lg text-gray-600 font-medium">{profile.companyName}</p>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-4 text-gray-600">
                        {profile.location && (
                            <div className="flex items-center gap-1">
                                <MapPin className="w-4 h-4" />
                                <span>{profile.location}</span>
                            </div>
                        )}
                        {profile.hourlyRate && (
                            <div className="flex items-center gap-1">
                                <DollarSign className="w-4 h-4" />
                                <span>₹{profile.hourlyRate}/hr</span>
                            </div>
                        )}
                        <div className="flex items-center gap-1">
                            <Mail className="w-4 h-4" />
                            <span>{profile.email}</span>
                        </div>
                    </div>

                    {profile.bio && (
                        <p className="text-gray-700 leading-relaxed max-w-2xl">
                            {profile.bio}
                        </p>
                    )}
                </div>
            </div>

            {/* Skills Section */}
            {profile.skills && profile.skills.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm p-8">
                    <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <User className="w-5 h-5" />
                        Skills
                    </h2>
                    <div className="flex flex-wrap gap-2">
                        {profile.skills.map((skill, index) => (
                            <span key={index} className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-sm font-medium">
                                {skill}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Portfolio Section */}
            {profile.portfolio && profile.portfolio.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm p-8">
                    <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Briefcase className="w-5 h-5" />
                        Portfolio
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {profile.portfolio.map((item, index) => (
                            <a
                                key={index}
                                href={item}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block p-4 border border-gray-200 rounded-lg hover:border-indigo-500 transition-colors"
                            >
                                <span className="text-indigo-600 font-medium break-all">{item}</span>
                            </a>
                        ))}
                    </div>
                </div>
            )}

            {/* Completed Projects */}
            {profile.completedProjects && profile.completedProjects.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm p-8">
                    <h2 className="text-xl font-bold text-gray-900 mb-4">Completed Projects</h2>
                    <div className="space-y-4">
                        {profile.completedProjects.map((project) => (
                            <div key={project.id} className="border-b border-gray-100 last:border-0 pb-4 last:pb-0">
                                <h3 className="font-semibold text-gray-900">{project.title}</h3>
                                <p className="text-sm text-gray-500 mt-1 line-clamp-2">{project.description}</p>
                                <span className="text-xs text-gray-400 mt-2 block">
                                    Completed on {new Date(project.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Reviews Section */}
            {profile.user?.reviewsReceived && profile.user.reviewsReceived.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm p-8">
                    <h2 className="text-xl font-bold text-gray-900 mb-4">Reviews</h2>
                    <div className="space-y-4">
                        {profile.user.reviewsReceived.map((review) => (
                            <div key={review.id} className="border rounded-lg p-4">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className="font-semibold">
                                            {review.reviewer.profile.companyName ||
                                                `${review.reviewer.profile.firstName} ${review.reviewer.profile.lastName}`}
                                        </div>
                                        <span className="text-gray-400">•</span>
                                        <span className="text-sm text-gray-500">
                                            {new Date(review.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <div className="flex items-center text-yellow-500">
                                        <span className="font-bold mr-1">{review.rating}</span>
                                        <span>★</span>
                                    </div>
                                </div>
                                <p className="text-gray-700 text-sm mb-2">{review.comment}</p>
                                <p className="text-xs text-gray-500">
                                    Project: {review.project.title}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {profile.user?.reviewsReceived && profile.user.reviewsReceived.length === 0 && (
                <div className="bg-white rounded-xl shadow-sm p-8">
                    <h2 className="text-xl font-bold text-gray-900 mb-4">Reviews</h2>
                    <p className="text-gray-500 italic">No reviews yet.</p>
                </div>
            )}
        </div>
    );
}
