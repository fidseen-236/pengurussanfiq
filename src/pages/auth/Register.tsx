import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { UserRole, ROLE_LABELS } from '@/types';
import { Eye, EyeOff, ChevronDown, UserPlus, Phone, Lock, Shield, User, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { sounds } from '@/utils/sounds';
import logoImg from '@/assets/logo-attaufiq.png';

const ROLES: UserRole[] = [
  'KETUA_SANTRI','WAKIL_KETUA_SANTRI','SEKRETARIS','BENDAHARA',
  'KEAMANAN','PENDIDIKAN','UBUDIYAH','TATA_BOGA','KESEHATAN','KEBERSIHAN'
];

const getPasswordStrength = (pw: string): { label: string; color: string; width: string; emoji: string } => {
  if (pw.length < 4) return { label: 'Sangat Lemah', color: 'bg-destructive', width: 'w-1/4', emoji: '😰' };
  if (pw.length < 6) return { label: 'Lemah', color: 'bg-accent', width: 'w-2/4', emoji: '😐' };
  if (pw.length < 8 || !/[A-Z]/.test(pw) || !/[0-9]/.test(pw)) return { label: 'Kuat', color: 'bg-primary', width: 'w-3/4', emoji: '💪' };
  return { label: 'Sangat Kuat', color: 'bg-secondary', width: 'w-full', emoji: '🔒' };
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
    if (!nama || !role || !noWa || !password) { sounds.error(); toast.error('Semua field harus diisi'); return; }
    if (password.length < 6) { sounds.error(); toast.error('Password minimal 6 karakter'); return; }
    setLoading(true);
    try {
      const cleanNum = noWa.replace(/[^0-9]/g, '');
      const email = `wa${cleanNum}@ponpesattaufiq.id`;
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      if (!data.user) throw new Error('Gagal membuat akun');

      const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id, nama, role, no_wa: noWa, is_active: false, otp_code: otpCode,
      });
      if (profileError) throw profileError;

      // Send OTP via WhatsApp (Fonnte)
      try {
        await fetch('https://api.fonnte.com/send', {
          method: 'POST',
          headers: { 'Authorization': '4pyNCYt5T4jw2MPyuaJ5' },
          body: new URLSearchParams({
            target: noWa,
            message: `🔐 Kode OTP PENGURUS SANFIQ: *${otpCode}*\n\nJANGAN BERIKAN KODE INI KEPADA SIAPAPUN.\n\n_Pesantren AT-TAUFIQ_`,
          }),
        });
      } catch {}

      sounds.success();
      toast.success('Registrasi berhasil! Verifikasi OTP dikirim ke WhatsApp. 📱');
      navigate('/verify-otp', { state: { noWa, userId: data.user.id } });
    } catch (err: any) {
      sounds.error();
      toast.error(err.message || 'Gagal registrasi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <div className="gradient-hero px-6 pt-12 pb-16 text-center relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary-foreground/5" />
        <div className="relative z-10">
          <div className="w-20 h-20 rounded-3xl bg-primary-foreground/15 backdrop-blur-sm flex items-center justify-center mx-auto mb-3 animate-bounce-in"
               style={{ boxShadow: '0 8px 32px rgba(0,0,0,.15)' }}>
            <img src={logoImg} alt="AT-TAUFIQ" className="w-16 h-16 object-contain" />
          </div>
          <h1 className="text-lg font-black text-primary-foreground tracking-tight flex items-center justify-center gap-2">
            Daftar Akun <Sparkles className="w-5 h-5 text-accent" />
          </h1>
          <p className="text-primary-foreground/50 text-[10px] font-medium tracking-wider uppercase">PENGURUS SANFIQ</p>
        </div>
      </div>

      <div className="flex-1 bg-background px-5 -mt-8 rounded-t-[2rem] pt-6 pb-8 relative z-20"
           style={{ boxShadow: '0 -4px 20px rgba(0,0,0,.05)' }}>
        <div className="space-y-3.5 stagger-children">
          <div>
            <label className="sanfiq-label flex items-center gap-1.5"><User className="w-3 h-3" /> Nama Lengkap</label>
            <input className="sanfiq-input" placeholder="Masukkan nama lengkap" value={nama} onChange={e => setNama(e.target.value)} />
          </div>

          <div>
            <label className="sanfiq-label flex items-center gap-1.5"><Shield className="w-3 h-3" /> Jabatan / Role</label>
            <div className="relative">
              <button type="button" className="sanfiq-input text-left flex items-center justify-between" onClick={() => { setShowRoleSelect(!showRoleSelect); sounds.pop(); }}>
                <span className={role ? 'text-foreground font-medium' : 'text-muted-foreground/60'}>{role ? ROLE_LABELS[role] : 'Pilih jabatan'}</span>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-300 ${showRoleSelect ? 'rotate-180' : ''}`} />
              </button>
              {showRoleSelect && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-card rounded-2xl overflow-hidden z-50 max-h-52 overflow-y-auto animate-fade-in-scale"
                     style={{ boxShadow: 'var(--shadow-elevated)' }}>
                  {ROLES.map(r => (
                    <button key={r} type="button" 
                            className={`w-full px-4 py-3 text-left text-sm font-medium transition-all active:bg-primary/10 flex items-center gap-2 ${role === r ? 'bg-primary/10 text-primary' : 'hover:bg-muted'}`}
                            onClick={() => { setRole(r); setShowRoleSelect(false); sounds.tap(); }}>
                      <Shield className="w-3.5 h-3.5" />
                      {ROLE_LABELS[r]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="sanfiq-label flex items-center gap-1.5"><Phone className="w-3 h-3" /> Nomor WhatsApp</label>
            <input className="sanfiq-input" placeholder="08xxxxxxxxxx" type="tel" value={noWa} onChange={e => setNoWa(e.target.value)} />
          </div>

          <div>
            <label className="sanfiq-label flex items-center gap-1.5"><Lock className="w-3 h-3" /> Password</label>
            <div className="relative">
              <input className="sanfiq-input pr-14" placeholder="Minimal 6 karakter" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} />
              <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl bg-muted flex items-center justify-center transition-all active:scale-90"
                      onClick={() => { setShowPw(!showPw); sounds.toggle(); }}>
                {showPw ? <EyeOff className="w-4 h-4 text-muted-foreground" /> : <Eye className="w-4 h-4 text-muted-foreground" />}
              </button>
            </div>
            {password && (
              <div className="mt-2.5 animate-fade-in-up">
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className={`h-full ${strength.color} ${strength.width} transition-all duration-500 rounded-full`} />
                </div>
                <p className="text-[10px] text-muted-foreground mt-1 font-medium">{strength.emoji} {strength.label}</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <button className="sanfiq-btn-primary flex items-center justify-center gap-2" disabled={loading} onClick={handleRegister}>
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                <span>Mendaftar...</span>
              </div>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Daftar</span>
              </>
            )}
          </button>
          <p className="text-center text-xs text-muted-foreground pt-1">
            Sudah punya akun? <Link to="/login" className="text-primary font-bold">Masuk</Link>
          </p>
        </div>

        <div className="text-center mt-8">
          <p className="text-[10px] text-muted-foreground/40 font-medium">©Copyright 2026 By Sekretaris Ganteng</p>
        </div>
      </div>
    </div>
  );
};

export default Register;
