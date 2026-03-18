import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Eye, EyeOff, Phone, Lock, LogIn, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { sounds } from '@/utils/sounds';
import logoImg from '@/assets/logo-attaufiq.png';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const [noWa, setNoWa] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!noWa || !password) { sounds.error(); toast.error('Semua field harus diisi'); return; }
    setLoading(true);
    try {
      const cleanNum = noWa.replace(/[^0-9]/g, '');
      const email = `wa${cleanNum}@ponpesattaufiq.id`;
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data: profile } = await supabase.from('profiles').select('is_active').eq('id', data.user.id).single();
      if (!profile?.is_active) {
        await supabase.auth.signOut();
        sounds.error();
        toast.error('Akun belum diverifikasi');
        navigate('/verify-otp', { state: { noWa, userId: data.user.id } });
        return;
      }
      sounds.success();
      toast.success('Login berhasil! 🎉');
      navigate('/dashboard');
    } catch (err: any) {
      sounds.error();
      toast.error(err.message || 'Gagal login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Header gradient with pattern */}
      <div className="gradient-hero px-6 pt-14 pb-20 text-center relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary-foreground/5" />
        <div className="absolute -bottom-20 -left-10 w-60 h-60 rounded-full bg-primary-foreground/5" />
        
        <div className="relative z-10">
          <div className="w-24 h-24 rounded-3xl bg-primary-foreground/15 backdrop-blur-sm flex items-center justify-center mx-auto mb-4 animate-bounce-in"
               style={{ boxShadow: '0 8px 32px rgba(0,0,0,.15)' }}>
            <img src={logoImg} alt="AT-TAUFIQ" className="w-20 h-20 object-contain" />
          </div>
          <h1 className="text-xl font-black text-primary-foreground tracking-tight">PENGURUS SANFIQ</h1>
          <p className="text-primary-foreground/50 text-[11px] mt-1 font-medium tracking-wider uppercase">Pondok Pesantren Putra AT-TAUFIQ</p>
        </div>
      </div>

      {/* Form card overlapping with iOS-style */}
      <div className="flex-1 bg-background px-5 -mt-10 rounded-t-[2rem] pt-7 pb-8 relative z-20" 
           style={{ boxShadow: '0 -4px 20px rgba(0,0,0,.05)' }}>
        <div className="animate-fade-in-up">
          <h2 className="text-xl font-black text-foreground mb-1 flex items-center gap-2">
            Masuk <Sparkles className="w-5 h-5 text-accent" />
          </h2>
          <p className="text-xs text-muted-foreground mb-6">Silahkan login untuk mengakses fitur</p>

          <div className="space-y-4">
            <div>
              <label className="sanfiq-label flex items-center gap-1.5">
                <Phone className="w-3 h-3" /> Nomor WhatsApp
              </label>
              <input className="sanfiq-input" placeholder="08xxxxxxxxxx" type="tel" value={noWa} onChange={e => setNoWa(e.target.value)} />
            </div>
            <div>
              <label className="sanfiq-label flex items-center gap-1.5">
                <Lock className="w-3 h-3" /> Password
              </label>
              <div className="relative">
                <input className="sanfiq-input pr-14" placeholder="Masukkan password" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} 
                       onKeyDown={e => e.key === 'Enter' && handleLogin()} />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl bg-muted flex items-center justify-center transition-all active:scale-90"
                        onClick={() => { setShowPw(!showPw); sounds.toggle(); }}>
                  {showPw ? <EyeOff className="w-4 h-4 text-muted-foreground" /> : <Eye className="w-4 h-4 text-muted-foreground" />}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <button className="sanfiq-btn-primary flex items-center justify-center gap-2" disabled={loading} onClick={handleLogin}>
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  <span>Masuk...</span>
                </div>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Masuk</span>
                </>
              )}
            </button>
            <p className="text-center text-xs text-muted-foreground pt-2">
              Belum punya akun? <Link to="/register" className="text-primary font-bold">Daftar</Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-10">
          <p className="text-[10px] text-muted-foreground/40 font-medium">©Copyright 2026 By Sekretaris Ganteng</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
