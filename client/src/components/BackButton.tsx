import { useNavigate } from 'react-router-dom';
import { Button } from './ui/Button';

interface BackButtonProps {
    className?: string;
}

export const BackButton = ({ className }: BackButtonProps) => {
    const navigate = useNavigate();

    return (
        <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className={`flex items-center gap-2 ${className}`}
        >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
        </Button>
    );
};
