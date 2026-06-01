import React from 'react';

interface SkeletonProps {
    className?: string;
    variant?: 'text' | 'circular' | 'rectangular';
    width?: string | number;
    height?: string | number;
    count?: number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
    className = '',
    variant = 'text',
    width,
    height,
    count = 1,
}) => {
    const baseClasses = 'animate-pulse bg-muted rounded';

    const variantClasses = {
        text: 'h-4',
        circular: 'rounded-full',
        rectangular: 'rounded-lg',
    };

    const style: React.CSSProperties = {
        width: width || '100%',
        height: height || (variant === 'text' ? '1rem' : '100%'),
    };

    if (count > 1) {
        return (
            <div className="space-y-2">
                {Array.from({ length: count }).map((_, index) => (
                    <div
                        key={index}
                        className={`${baseClasses} ${variantClasses[variant]} ${className}`}
                        style={style}
                    />
                ))}
            </div>
        );
    }

    return (
        <div
            className={`${baseClasses} ${variantClasses[variant]} ${className}`}
            style={style}
        />
    );
};

// Specialized skeleton components
export const ProjectCardSkeleton = () => (
    <div className="card p-6 space-y-4">
        <div className="flex justify-between items-start">
            <div className="flex-1 space-y-3">
                <Skeleton width="70%" height="1.5rem" />
                <Skeleton width="40%" height="0.875rem" />
            </div>
            <Skeleton variant="rectangular" width="80px" height="2rem" />
        </div>
        <Skeleton count={3} />
        <div className="flex gap-2">
            <Skeleton variant="rectangular" width="60px" height="1.5rem" />
            <Skeleton variant="rectangular" width="60px" height="1.5rem" />
            <Skeleton variant="rectangular" width="60px" height="1.5rem" />
        </div>
    </div>
);

export const DashboardStatSkeleton = () => (
    <div className="card p-6 space-y-3">
        <Skeleton width="60%" height="0.875rem" />
        <Skeleton width="40%" height="2rem" />
    </div>
);

export const ProfileSkeleton = () => (
    <div className="card p-8 space-y-6">
        <div className="flex items-center gap-6">
            <Skeleton variant="circular" width="100px" height="100px" />
            <div className="flex-1 space-y-3">
                <Skeleton width="50%" height="1.5rem" />
                <Skeleton width="30%" height="1rem" />
            </div>
        </div>
        <div className="space-y-4">
            <Skeleton count={5} />
        </div>
    </div>
);

export const TableSkeleton = ({ rows = 5 }: { rows?: number }) => (
    <div className="card overflow-hidden">
        <div className="p-4 border-b border-border">
            <Skeleton width="30%" height="1.25rem" />
        </div>
        <div className="divide-y divide-border">
            {Array.from({ length: rows }).map((_, index) => (
                <div key={index} className="p-4 flex gap-4">
                    <Skeleton width="25%" />
                    <Skeleton width="25%" />
                    <Skeleton width="25%" />
                    <Skeleton width="25%" />
                </div>
            ))}
        </div>
    </div>
);
