import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import { Button } from './ui/Button';
import { Upload, X } from 'lucide-react';

interface DeliverMilestoneModalProps {
    isOpen: boolean;
    onClose: () => void;
    milestoneId: string;
    projectId: string;
}

const DeliverMilestoneModal = ({ isOpen, onClose, milestoneId, projectId }: DeliverMilestoneModalProps) => {
    const queryClient = useQueryClient();
    const [deliverableUrl, setDeliverableUrl] = useState('');
    const [attachments, setAttachments] = useState<string[]>([]);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');

    const deliverMutation = useMutation({
        mutationFn: (data: { deliverableUrl?: string; attachments?: string[] }) =>
            api.put(`/milestones/${milestoneId}/deliver`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['project', projectId] });
            onClose();
            setDeliverableUrl('');
            setAttachments([]);
        },
        onError: (error: any) => {
            setError(error.response?.data?.message || 'Failed to deliver milestone');
        },
    });

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setUploading(true);
        setError('');

        try {
            const data = new FormData();
            data.append('file', file);
            data.append('projectId', projectId);
            data.append('milestoneId', milestoneId);
            data.append('accessRole', 'CLIENT'); // Visible to client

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

    const removeAttachment = (index: number) => {
        setAttachments(attachments.filter((_, i) => i !== index));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        deliverMutation.mutate({
            deliverableUrl: deliverableUrl || undefined,
            attachments: attachments.length > 0 ? attachments : undefined,
        });
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
                <h2 className="text-xl font-bold mb-4 text-foreground">Deliver Milestone</h2>

                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-foreground mb-1">
                            External Link (Optional)
                        </label>
                        <input
                            type="url"
                            className="input-field w-full"
                            value={deliverableUrl}
                            onChange={(e) => setDeliverableUrl(e.target.value)}
                            placeholder="https://github.com/..."
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-foreground mb-1">
                            Attachments
                        </label>
                        <div className="flex items-center gap-2 mb-2">
                            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                                <Upload className="w-4 h-4" />
                                Upload File
                                <input
                                    type="file"
                                    className="hidden"
                                    onChange={handleFileUpload}
                                    disabled={uploading}
                                />
                            </label>
                            {uploading && <span className="text-sm text-muted-foreground">Uploading...</span>}
                        </div>

                        {attachments.length > 0 && (
                            <div className="space-y-2">
                                {attachments.map((url, index) => (
                                    <div key={index} className="flex items-center justify-between bg-muted p-2 rounded text-sm">
                                        <span className="truncate max-w-[200px]">{url.split('/').pop()}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeAttachment(index)}
                                            className="text-red-500 hover:text-red-700"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={deliverMutation.isPending || uploading}
                        >
                            {deliverMutation.isPending ? 'Submitting...' : 'Mark as Delivered'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default DeliverMilestoneModal;
