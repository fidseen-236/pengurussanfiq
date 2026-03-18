import React from 'react';

const SkeletonCard: React.FC = () => (
  <div className="sanfiq-card animate-pulse">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-2xl bg-muted" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-muted rounded-full w-3/4" />
        <div className="h-2.5 bg-muted rounded-full w-1/2" />
      </div>
    </div>
  </div>
);

export const SkeletonList: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="stagger-children">
    <div className="animate-pulse mb-5">
      <div className="h-5 bg-muted rounded-full w-2/5 mb-2" />
      <div className="h-3 bg-muted rounded-full w-3/5" />
    </div>
    {Array.from({ length: count }).map((_, i) => <SkeletonCard key={i} />)}
  </div>
);

export default SkeletonCard;
