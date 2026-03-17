import React, { useEffect, useState } from 'react';
import logoImg from '@/assets/logo-attaufiq.png';

const SplashScreen: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setFadeOut(true), 2000);
    const timer2 = setTimeout(onDone, 2400);
    return () => { clearTimeout(timer); clearTimeout(timer2); };
  }, [onDone]);

  return (
    <div className={`fixed inset-0 z-[200] flex flex-col items-center justify-center gradient-hero ${fadeOut ? 'splash-fade-out' : ''}`}>
      <img src={logoImg} alt="AT-TAUFIQ" className="w-28 h-28 object-contain splash-logo mb-4" />
      <h1 className="text-xl font-extrabold text-primary-foreground splash-text">PENGURUS SANFIQ</h1>
      <p className="text-primary-foreground/70 text-xs splash-text mt-1">Pondok Pesantren Putra AT-TAUFIQ</p>
    </div>
  );
};

export default SplashScreen;
