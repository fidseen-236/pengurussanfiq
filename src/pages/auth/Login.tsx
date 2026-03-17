import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const [noWa, setNoWa] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!noWa || !password) {
      toast.error('Semua field harus diisi');
      return;
    }
    setLoading(true);
    try {
      const email = `${noWa.replace(/[^0-9]/g, '')}@sanfiq.local`;
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      // Check if verified
      const { data: profile } = await supabase.from('profiles').select('is_active').eq('id', data.user.id).single();
      if (!profile?.is_active) {
        await supabase.auth.signOut();
        toast.error('Akun belum diverifikasi. Silakan verifikasi OTP terlebih dahulu.');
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
    <div className="min-h-dvh bg-background flex flex-col px-5 py-8">
      <div className="mb-8">
        <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mb-4">
          <span className="text-primary-foreground font-extrabold text-xl">PS</span>
        </div>
        <h1 className="text-2xl font-extrabold text-foreground">Masuk</h1>
        <p className="text-muted-foreground text-sm mt-1">PENGURUS SANFIQ - Pesantren AT-TAUFIQ</p>
      </div>

      <div className="space-y-4 flex-1">
        <div>
          <label className="sanfiq-label">Nomor WhatsApp</label>
          <input className="sanfiq-input" placeholder="08xxxxxxxxxx" type="tel" value={noWa} onChange={e => setNoWa(e.target.value)} />
        </div>
        <div>
          <label className="sanfiq-label">Password</label>
          <div className="relative">
            <input className="sanfiq-input pr-12" placeholder="Masukkan password" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowPw(!showPw)}>
              {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 space-y-3">
        <button className="sanfiq-btn-primary" disabled={loading} onClick={handleLogin}>
          {loading ? 'Masuk...' : 'Masuk'}
        </button>
        <p className="text-center text-sm text-muted-foreground">
          Belum punya akun?{' '}
          <Link to="/register" className="text-primary font-semibold">Daftar</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
