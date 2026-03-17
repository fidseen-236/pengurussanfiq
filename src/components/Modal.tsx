import React from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[480px] bg-card rounded-t-3xl p-5 pb-8 animate-slide-up max-h-[85dvh] overflow-y-auto">
        <div className="w-10 h-1 rounded-full bg-border mx-auto mb-4" />
        <h3 className="text-lg font-bold text-foreground mb-4">{title}</h3>
        {children}
      </div>
    </div>
  );
};

export default Modal;
