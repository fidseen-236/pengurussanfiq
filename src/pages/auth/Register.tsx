import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { UserRole, ROLE_LABELS } from '@/types';
import { Eye, EyeOff, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';

const ROLES: UserRole[] = [
  'KETUA_SANTRI','WAKIL_KETUA_SANTRI','SEKRETARIS','BENDAHARA',
  'KEAMANAN','PENDIDIKAN','UBUDIYAH','TATA_BOGA','KESEHATAN','KEBERSIHAN'
];

const getPasswordStrength = (pw: string): { label: string; color: string; width: string } => {
  if (pw.length < 4) return { label: 'Sangat Lemah', color: 'bg-destructive', width: 'w-1/4' };
  if (pw.length < 6) return { label: 'Lemah', color: 'bg-accent', width: 'w-2/4' };
  if (pw.length < 8 || !/[A-Z]/.test(pw) || !/[0-9]/.test(pw)) return { label: 'Kuat', color: 'bg-primary', width: 'w-3/4' };
  return { label: 'Sangat Kuat', color: 'bg-secondary', width: 'w-full' };
};

const Register: React.FC = () => {
  const navigate = useNavigate();
  const [nama, setNama] = useState('');
  const [role, setRole] = useState<UserRole | ''>('');
  const [noWa, setNoWa] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showRoleSelect, setShowRoleSelect] = useState(false);

  const strength = getPasswordStrength(password);

  const handleRegister = async () => {
    if (!nama || !role || !noWa || !password) {
      toast.error('Semua field harus diisi');
      return;
    }
    if (password.length < 6) {
      toast.error('Password minimal 6 karakter');
      return;
    }
    setLoading(true);
    try {
      const email = `${noWa.replace(/[^0-9]/g, '')}@sanfiq.local`;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });
      if (error) throw error;
      if (!data.user) throw new Error('Gagal membuat akun');

      const otpCode = Math.floor(1000 + Math.random() * 9000).toString();

      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id,
        nama,
        role,
        no_wa: noWa,
        is_active: false,
        otp_code: otpCode,
      });
      if (profileError) throw profileError;

      // Send OTP via Fonnte
      try {
        await fetch('https://api.fonnte.com/send', {
          method: 'POST',
          headers: { 'Authorization': '4pyNCYt5T4jw2MPyuaJ5' },
          body: new URLSearchParams({
            target: noWa,
            message: `Kode OTP PENGURUS SANFIQ: ${otpCode}. JANGAN BERIKAN KODE INI KEPADA SIAPAPUN.`,
          }),
        });
      } catch {
        // OTP send might fail in some environments, continue anyway
      }

      toast.success('Registrasi berhasil! Verifikasi OTP dikirim ke WhatsApp.');
      navigate('/verify-otp', { state: { noWa, userId: data.user.id } });
    } catch (err: any) {
      toast.error(err.message || 'Gagal registrasi');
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
        <h1 className="text-2xl font-extrabold text-foreground">Daftar Akun</h1>
        <p className="text-muted-foreground text-sm mt-1">PENGURUS SANFIQ - Pesantren AT-TAUFIQ</p>
      </div>

      <div className="space-y-4 flex-1">
        <div>
          <label className="sanfiq-label">Nama Lengkap</label>
          <input className="sanfiq-input" placeholder="Masukkan nama lengkap" value={nama} onChange={e => setNama(e.target.value)} />
        </div>

        <div>
          <label className="sanfiq-label">Jabatan / Role</label>
          <div className="relative">
            <button type="button" className="sanfiq-input text-left flex items-center justify-between" onClick={() => setShowRoleSelect(!showRoleSelect)}>
              <span className={role ? 'text-foreground' : 'text-muted-foreground'}>
                {role ? ROLE_LABELS[role] : 'Pilih jabatan'}
              </span>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </button>
            {showRoleSelect && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-card rounded-2xl overflow-hidden z-50 max-h-60 overflow-y-auto" style={{ boxShadow: 'var(--shadow-elevated, 0 4px 12px rgba(0,0,0,0.1))' }}>
                {ROLES.map(r => (
                  <button key={r} type="button" className="w-full px-4 py-3 text-left text-sm hover:bg-muted transition-colors" onClick={() => { setRole(r); setShowRoleSelect(false); }}>
                    {ROLE_LABELS[r]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="sanfiq-label">Nomor WhatsApp</label>
          <input className="sanfiq-input" placeholder="08xxxxxxxxxx" type="tel" value={noWa} onChange={e => setNoWa(e.target.value)} />
        </div>

        <div>
          <label className="sanfiq-label">Password</label>
          <div className="relative">
            <input className="sanfiq-input pr-12" placeholder="Minimal 6 karakter" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowPw(!showPw)}>
              {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          {password && (
            <div className="mt-2">
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div className={`h-full ${strength.color} ${strength.width} transition-all duration-300 rounded-full`} />
              </div>
              <p className="text-xs text-muted-foreground mt-1">{strength.label}</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 space-y-3">
        <button className="sanfiq-btn-primary" disabled={loading} onClick={handleRegister}>
          {loading ? 'Mendaftar...' : 'Daftar'}
        </button>
        <p className="text-center text-sm text-muted-foreground">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-primary font-semibold">Masuk</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
