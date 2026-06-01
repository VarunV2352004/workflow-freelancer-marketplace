import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuthStore } from '../store/authStore';

interface MilestoneForm {
    title: string;
    description: string;
    amount: string;
    dueDate: string;
}

const CreateProject = () => {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        budget: '',
        deadline: '',
        tags: '',
        skillsRequired: '',
    });
    const [attachments, setAttachments] = useState<string[]>([]);
    const [milestones, setMilestones] = useState<MilestoneForm[]>([]);
    const [error, setError] = useState('');
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        if (user && user.role !== 'CLIENT') {
            navigate('/');
        }
    }, [user, navigate]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleMilestoneChange = (
        index: number,
        field: keyof MilestoneForm,
        value: string
    ) => {
        const next = [...milestones];
        next[index][field] = value;
        setMilestones(next);
    };

    const addMilestone = () => {
        setMilestones([
            ...milestones,
            { title: '', description: '', amount: '', dueDate: '' },
        ]);
    };

    const removeMilestone = (index: number) => {
        setMilestones(milestones.filter((_, i) => i !== index));
    };

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setError('');
        try {
            const data = new FormData();
            data.append('file', file);
            const response = await api.post('/uploads', data, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setAttachments((prev) => [...prev, response.data.url]);
        } catch (err: any) {
            setError(err.response?.data?.message || 'File upload failed');
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        try {
            const payload = {
                ...formData,
                budget: parseFloat(formData.budget),
                deadline: formData.deadline ? new Date(formData.deadline).toISOString() : undefined,
                tags: formData.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
                skillsRequired: formData.skillsRequired
                    .split(',')
                    .map((tag) => tag.trim())
                    .filter(Boolean),
                attachments,
                milestones: milestones
                    .filter((m) => m.title && m.amount)
                    .map((milestone) => ({
                        title: milestone.title,
                        description: milestone.description,
                        amount: Number(milestone.amount),
                        dueDate: milestone.dueDate ? new Date(milestone.dueDate).toISOString() : undefined,
                    })),
            };

            await api.post('/projects', payload);
            navigate('/projects');
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.message || 'Failed to create project');
        }
    };

    if (user?.role !== 'CLIENT') return null;

    return (
        <div className="max-w-2xl mx-auto bg-white shadow rounded-lg p-8">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Post a New Project</h1>
                <Button variant="outline" onClick={() => navigate(-1)}>
                    Back
                </Button>
            </div>

            {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-6">
                <Input
                    label="Project Title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                    placeholder="e.g. Build an E-commerce Website"
                />

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="description">
                        Description
                    </label>
                    <textarea
                        id="description"
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        required
                        rows={5}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Describe the project details..."
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Input
                        label="Budget (₹)"
                        name="budget"
                        type="number"
                        value={formData.budget}
                        onChange={handleChange}
                        required
                        placeholder="5000"
                    />

                    <Input
                        label="Deadline"
                        name="deadline"
                        type="date"
                        value={formData.deadline}
                        onChange={handleChange}
                        required
                    />
                </div>

                <Input
                    name="tags"
                    label="Tags (comma separated)"
                    value={formData.tags}
                    onChange={handleChange}
                    placeholder="React, Node.js, TypeScript"
                />
                <Input
                    name="skillsRequired"
                    label="Skills Required"
                    value={formData.skillsRequired}
                    onChange={handleChange}
                    placeholder="GraphQL, Tailwind, Testing"
                />

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="project-attachment">
                        Attachments
                    </label>
                    <input id="project-attachment" type="file" onChange={handleFileUpload} disabled={uploading} />
                    <div className="mt-2 flex flex-wrap gap-2">
                        {attachments.map((url) => (
                            <a
                                key={url}
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sm text-blue-600 underline"
                            >
                                {url.split('/').pop()}
                            </a>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-lg font-semibold">Milestones</h2>
                        <Button type="button" variant="outline" onClick={addMilestone}>
                            Add Milestone
                        </Button>
                    </div>
                    {milestones.map((milestone, index) => (
                        <div key={index} className="border rounded-lg p-4 space-y-3">
                            <Input
                                label="Title"
                                value={milestone.title}
                                onChange={(e) =>
                                    handleMilestoneChange(index, 'title', e.target.value)
                                }
                            />
                            <Input
                                label="Amount"
                                type="number"
                                value={milestone.amount}
                                onChange={(e) =>
                                    handleMilestoneChange(index, 'amount', e.target.value)
                                }
                            />
                            <Input
                                label="Due Date"
                                type="date"
                                value={milestone.dueDate}
                                onChange={(e) =>
                                    handleMilestoneChange(index, 'dueDate', e.target.value)
                                }
                            />
                            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor={`milestone-desc-${index}`}>
                                Description
                            </label>
                            <textarea
                                id={`milestone-desc-${index}`}
                                value={milestone.description}
                                onChange={(e) =>
                                    handleMilestoneChange(index, 'description', e.target.value)
                                }
                                rows={3}
                                className="w-full border rounded-md px-3 py-2"
                                placeholder="Milestone details"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => removeMilestone(index)}
                            >
                                Remove
                            </Button>
                        </div>
                    ))}
                </div>

                <div className="flex justify-end gap-4">
                    <Button type="button" variant="outline" onClick={() => navigate('/')}>
                        Cancel
                    </Button>
                    <Button type="submit">Post Project</Button>
                </div>
            </form>
        </div>
    );
};

export default CreateProject;
