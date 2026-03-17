import React from 'react';

const SkeletonCard: React.FC = () => (
  <div className="sanfiq-card space-y-3">
    <div className="skeleton-pulse h-4 w-1/3" />
    <div className="skeleton-pulse h-3 w-2/3" />
    <div className="skeleton-pulse h-3 w-1/2" />
  </div>
);

export const SkeletonList: React.FC<{ count?: number }> = ({ count = 3 }) => (
  <div className="space-y-4">{Array.from({ length: count }).map((_, i) => <SkeletonCard key={i} />)}</div>
);

export default SkeletonCard;
