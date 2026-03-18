import React from 'react';
import { Inbox } from 'lucide-react';

const EmptyState: React.FC<{ title: string; description?: string; action?: React.ReactNode; icon?: React.ReactNode }> = ({ title, description, action, icon }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center animate-fade-in-scale">
    <div className="w-20 h-20 rounded-3xl bg-muted/60 flex items-center justify-center mb-5 animate-float">
      {icon || <Inbox className="w-8 h-8 text-muted-foreground/50" />}
    </div>
    <h3 className="text-base font-bold text-foreground mb-1.5">{title}</h3>
    {description && <p className="text-sm text-muted-foreground mb-5 max-w-[260px]">{description}</p>}
    {action}
  </div>
);

export default EmptyState;
