import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import api from '../api/axios';
import { Button } from './ui/Button';

interface ReportDisputeModalProps {
    isOpen: boolean;
    onClose: () => void;
    projectId: string;
    reportedId?: string; // Optional: if reporting a specific user
}

const ReportDisputeModal = ({ isOpen, onClose, projectId, reportedId }: ReportDisputeModalProps) => {
    const [reason, setReason] = useState('');
    const [description, setDescription] = useState('');

    const mutation = useMutation({
        mutationFn: (data: { projectId: string; reportedId?: string; reason: string; description: string }) =>
            api.post('/disputes', data),
        onSuccess: () => {
            alert('Dispute reported successfully. An admin will review it shortly.');
            onClose();
            setReason('');
            setDescription('');
        },
        onError: (error: any) => {
            alert(error.response?.data?.message || 'Failed to report dispute');
        },
    });

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        mutation.mutate({ projectId, reportedId, reason, description });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <h2 className="text-xl font-bold mb-4">Report Dispute</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Reason</label>
                        <input
                            type="text"
                            required
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g., Incomplete work, Unresponsive"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Description</label>
                        <textarea
                            required
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
                            rows={4}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Provide detailed information about the issue..."
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" variant="primary" disabled={mutation.isPending}>
                            {mutation.isPending ? 'Submitting...' : 'Submit Report'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ReportDisputeModal;
