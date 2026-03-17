import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import logoImg from '@/assets/logo-attaufiq.png';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const [noWa, setNoWa] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!noWa || !password) { toast.error('Semua field harus diisi'); return; }
    setLoading(true);
    try {
      const email = `${noWa.replace(/[^0-9]/g, '')}@sanfiq.local`;
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data: profile } = await supabase.from('profiles').select('is_active').eq('id', data.user.id).single();
      if (!profile?.is_active) {
        await supabase.auth.signOut();
        toast.error('Akun belum diverifikasi');
        navigate('/verify-otp', { state: { noWa, userId: data.user.id } });
        return;
      }
      toast.success('Login berhasil!');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.message || 'Gagal login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Header gradient */}
      <div className="gradient-hero px-6 pt-12 pb-16 text-center">
        <img src={logoImg} alt="AT-TAUFIQ" className="w-20 h-20 object-contain mx-auto mb-3" />
        <h1 className="text-lg font-extrabold text-primary-foreground">PENGURUS SANFIQ</h1>
        <p className="text-primary-foreground/70 text-xs mt-0.5">Pondok Pesantren Putra AT-TAUFIQ</p>
      </div>

      {/* Form card overlapping */}
      <div className="flex-1 bg-background px-5 -mt-8 rounded-t-3xl pt-6 pb-8">
        <h2 className="text-lg font-bold text-foreground mb-1">Masuk</h2>
        <p className="text-xs text-muted-foreground mb-5">Silahkan login untuk mengakses fitur</p>

        <div className="space-y-4">
          <div>
            <label className="sanfiq-label">Nomor WhatsApp</label>
            <input className="sanfiq-input" placeholder="08xxxxxxxxxx" type="tel" value={noWa} onChange={e => setNoWa(e.target.value)} />
          </div>
          <div>
            <label className="sanfiq-label">Password</label>
            <div className="relative">
              <input className="sanfiq-input pr-12" placeholder="Masukkan password" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} />
              <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowPw(!showPw)}>
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <button className="sanfiq-btn-primary" disabled={loading} onClick={handleLogin}>
            {loading ? 'Masuk...' : 'Masuk'}
          </button>
          <p className="text-center text-xs text-muted-foreground">
            Belum punya akun? <Link to="/register" className="text-primary font-semibold">Daftar</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
