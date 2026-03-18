import React, { useEffect, useState } from 'react';
import logoImg from '@/assets/logo-attaufiq.png';
import { sounds } from '@/utils/sounds';

const SplashScreen: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [fadeOut, setFadeOut] = useState(false);
  const [particles] = useState(() => 
    Array.from({ length: 12 }, (_, i) => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 3 + Math.random() * 6,
      delay: Math.random() * 2,
      duration: 2 + Math.random() * 3,
    }))
  );

  useEffect(() => {
    sounds.notification();
    const t1 = setTimeout(() => setFadeOut(true), 2200);
    const t2 = setTimeout(onDone, 2700);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onDone]);

  return (
    <div className={`fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden ${fadeOut ? 'splash-fade-out' : ''}`}
         style={{ background: 'var(--gradient-hero)' }}>
      {/* Floating particles */}
      {particles.map((p, i) => (
        <div key={i} className="absolute rounded-full bg-primary-foreground/10 animate-float"
             style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s` }} />
      ))}
      
      {/* Glow ring */}
      <div className="absolute w-48 h-48 rounded-full opacity-20"
           style={{ background: 'radial-gradient(circle, hsl(var(--primary-foreground) / 0.3), transparent 70%)' }} />
      
      <img src={logoImg} alt="AT-TAUFIQ" className="w-32 h-32 object-contain splash-logo mb-5 drop-shadow-2xl relative z-10" />
      <h1 className="text-2xl font-black text-primary-foreground splash-text tracking-tight relative z-10">PENGURUS SANFIQ</h1>
      <p className="text-primary-foreground/60 text-xs splash-text mt-2 font-medium tracking-widest uppercase relative z-10">Pondok Pesantren Putra AT-TAUFIQ</p>
      
      {/* Loading dots */}
      <div className="flex gap-1.5 mt-8 splash-text relative z-10" style={{ animationDelay: '0.8s' }}>
        {[0,1,2].map(i => (
          <div key={i} className="w-2 h-2 rounded-full bg-primary-foreground/40 animate-bounce" 
               style={{ animationDelay: `${i * 0.15}s`, animationDuration: '0.6s' }} />
        ))}
      </div>
    </div>
  );
};

export default SplashScreen;
