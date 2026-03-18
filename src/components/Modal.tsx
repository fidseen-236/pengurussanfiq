import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { sounds } from '@/utils/sounds';

const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  const [visible, setVisible] = useState(false);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (open) {
      setVisible(true);
      setAnimating(true);
      sounds.slide();
      requestAnimationFrame(() => setAnimating(false));
    } else if (visible) {
      setAnimating(true);
      const t = setTimeout(() => { setVisible(false); setAnimating(false); }, 350);
      return () => clearTimeout(t);
    }
  }, [open]);

  if (!visible) return null;

  const isClosing = !open && visible;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      <div 
        className={`absolute inset-0 bg-foreground/25 backdrop-blur-sm transition-opacity duration-300 ${isClosing ? 'opacity-0' : 'opacity-100'}`}
        onClick={onClose} 
      />
      <div className={`relative w-full max-w-[480px] bg-card rounded-t-[2rem] p-5 pb-8 max-h-[85dvh] overflow-y-auto
                       ${isClosing ? 'animate-slide-down' : 'animate-slide-up-spring'}`}
           style={{ boxShadow: '0 -10px 40px rgba(0,0,0,.1)' }}>
        {/* Handle bar */}
        <div className="w-10 h-1 rounded-full bg-border mx-auto mb-4" />
        
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-foreground">{title}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center transition-all active:scale-90">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
        {children}
      </div>
      <style>{`
        @keyframes slide-down { 
          from { transform: translateY(0); opacity: 1; } 
          to { transform: translateY(100%); opacity: 0; } 
        }
        .animate-slide-down { animation: slide-down 0.35s cubic-bezier(0.4, 0, 1, 1) forwards; }
      `}</style>
    </div>
  );
};

export default Modal;
