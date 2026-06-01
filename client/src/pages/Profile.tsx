import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { User, Briefcase, MapPin, DollarSign, Code, Link as LinkIcon, Save } from 'lucide-react';
import api from '../api/axios';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';
import { ProfileSkeleton } from '../components/Skeleton';

const Profile = () => {
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const { data, isLoading } = useQuery({
        queryKey: ['profile'],
        queryFn: async () => {
            const { data } = await api.get('/profile');
            return data;
        },
    });

    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        bio: '',
        skills: '',
        companyName: '',
        location: '',
        hourlyRate: '',
        portfolio: '',
    });

    useEffect(() => {
        if (data) {
            setForm({
                firstName: data.firstName || '',
                lastName: data.lastName || '',
                bio: data.bio || '',
                skills: data.skills?.join(', ') || '',
                companyName: data.companyName || '',
                location: data.location || '',
                hourlyRate: data.hourlyRate || '',
                portfolio: data.portfolio?.join(', ') || '',
            });
        }
    }, [data]);

    const mutation = useMutation({
        mutationFn: () =>
            api.put('/profile', {
                ...form,
                skills: form.skills.split(',').map((skill: string) => skill.trim()).filter(Boolean),
                portfolio: form.portfolio.split(',').map((link: string) => link.trim()).filter(Boolean),
                hourlyRate: form.hourlyRate ? parseFloat(form.hourlyRate) : null,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['profile'] });
            alert('Profile updated successfully!');
        },
        onError: (error: any) => {
            alert(error.response?.data?.message || 'Failed to update profile');
        },
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        mutation.mutate();
    };

    const isFreelancer = user?.role === 'FREELANCER';
    const isClient = user?.role === 'CLIENT';

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const item = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 }
    };

    if (isLoading) {
        return (
            <div className="max-w-4xl mx-auto space-y-8">
                <ProfileSkeleton />
            </div>
        );
    }

    return (
        <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="max-w-4xl mx-auto space-y-8"
        >
            {/* Header */}
            <motion.div variants={item} className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Edit Profile</h1>
                    <p className="text-muted-foreground mt-1">Update your personal information</p>
                </div>
                <span className={`badge ${user?.role === 'FREELANCER' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300' :
                    user?.role === 'CLIENT' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                        'badge-default'
                    }`}>
                    {user?.role}
                </span>
            </motion.div>

            <form className="space-y-6" onSubmit={handleSubmit}>
                {/* Basic Information */}
                <motion.div variants={item} className="card p-8 space-y-6">
                    <div className="flex items-center gap-3 border-b border-border pb-4">
                        <div className="p-2 bg-primary/10 dark:bg-primary/20 rounded-lg">
                            <User className="w-5 h-5 text-primary" />
                        </div>
                        <h2 className="text-xl font-semibold text-foreground">Basic Information</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-foreground mb-2">Email Address</label>
                            <input
                                type="email"
                                value={user?.email || ''}
                                disabled
                                className="input-field w-full opacity-70 cursor-not-allowed bg-muted"
                            />
                            <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
                        </div>
                        <Input
                            name="firstName"
                            label="First Name"
                            value={form.firstName}
                            onChange={handleChange}
                            required
                        />
                        <Input
                            name="lastName"
                            label="Last Name"
                            value={form.lastName}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-foreground mb-2" htmlFor="profile-bio">
                            Bio
                        </label>
                        <textarea
                            id="profile-bio"
                            name="bio"
                            value={form.bio}
                            onChange={handleChange}
                            rows={4}
                            className="textarea-field"
                            placeholder="Tell us about yourself..."
                        />
                    </div>

                    <div className="relative">
                        <MapPin className="absolute left-3 top-10 w-5 h-5 text-muted-foreground" />
                        <Input
                            name="location"
                            label="Location"
                            value={form.location}
                            onChange={handleChange}
                            placeholder="e.g. New York, USA"
                            className="pl-10"
                        />
                    </div>
                </motion.div>

                {/* Client Details */}
                {isClient && (
                    <motion.div variants={item} className="card p-8 space-y-6">
                        <div className="flex items-center gap-3 border-b border-border pb-4">
                            <div className="p-2 bg-blue-500/10 dark:bg-blue-500/20 rounded-lg">
                                <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <h2 className="text-xl font-semibold text-foreground">Company Details</h2>
                        </div>
                        <Input
                            name="companyName"
                            label="Company Name"
                            value={form.companyName}
                            onChange={handleChange}
                            placeholder="Your Company Ltd."
                        />
                    </motion.div>
                )}

                {/* Freelancer Details */}
                {isFreelancer && (
                    <motion.div variants={item} className="card p-8 space-y-6">
                        <div className="flex items-center gap-3 border-b border-border pb-4">
                            <div className="p-2 bg-purple-500/10 dark:bg-purple-500/20 rounded-lg">
                                <Code className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <h2 className="text-xl font-semibold text-foreground">Professional Details</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="relative">
                                <DollarSign className="absolute left-3 top-10 w-5 h-5 text-muted-foreground" />
                                <Input
                                    name="hourlyRate"
                                    label="Hourly Rate ($)"
                                    type="number"
                                    value={form.hourlyRate}
                                    onChange={handleChange}
                                    placeholder="0.00"
                                    className="pl-10"
                                />
                            </div>
                            <Input
                                name="skills"
                                label="Skills (comma separated)"
                                value={form.skills}
                                onChange={handleChange}
                                placeholder="React, Node.js, TypeScript..."
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                                <LinkIcon className="w-4 h-4" />
                                Portfolio Links (comma separated)
                            </label>
                            <textarea
                                name="portfolio"
                                value={form.portfolio}
                                onChange={handleChange}
                                rows={3}
                                className="textarea-field"
                                placeholder="https://github.com/me, https://dribbble.com/me..."
                            />
                        </div>
                    </motion.div>
                )}

                {/* Save Button */}
                <motion.div variants={item} className="flex justify-end">
                    <Button
                        type="submit"
                        disabled={mutation.isPending}
                        size="lg"
                        className="btn-primary flex items-center gap-2"
                    >
                        <Save className="w-5 h-5" />
                        {mutation.isPending ? 'Saving Changes...' : 'Save Profile'}
                    </Button>
                </motion.div>
            </form>
        </motion.div>
    );
};

export default Profile;
