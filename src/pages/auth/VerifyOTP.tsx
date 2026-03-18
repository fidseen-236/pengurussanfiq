import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { sounds } from '@/utils/sounds';
import { ShieldCheck, RefreshCw, MessageCircle } from 'lucide-react';
import logoImg from '@/assets/logo-attaufiq.png';

const VerifyOTP: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { noWa } = (location.state as any) || {};
  const [otp, setOtp] = useState(['', '', '', '']);
  const [loading, setLoading] = useState(false);
  const inputRefs = [
    React.useRef<HTMLInputElement>(null),
    React.useRef<HTMLInputElement>(null),
    React.useRef<HTMLInputElement>(null),
    React.useRef<HTMLInputElement>(null),
  ];

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value) {
      sounds.pop();
      if (index < 3) inputRefs[index + 1].current?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) inputRefs[index - 1].current?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 4) { sounds.error(); toast.error('Masukkan 4 digit kode OTP'); return; }
    setLoading(true);
    try {
      const { data: profile, error } = await supabase.from('profiles').select('otp_code').eq('no_wa', noWa).single();
      if (error) throw error;
      if (profile?.otp_code !== code) { sounds.error(); toast.error('Kode OTP salah'); setLoading(false); return; }
      await supabase.from('profiles').update({ is_active: true, otp_code: null }).eq('no_wa', noWa);
      sounds.success();
      toast.success('Verifikasi berhasil! 🎉 Silakan login.');
      navigate('/login');
    } catch (err: any) {
      sounds.error();
      toast.error(err.message || 'Gagal verifikasi');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
      await supabase.from('profiles').update({ otp_code: otpCode }).eq('no_wa', noWa);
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
      sounds.notification();
      toast.success('OTP baru telah dikirim via WhatsApp 📱');
    } catch { toast.error('Gagal mengirim ulang OTP'); }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <div className="gradient-hero px-6 pt-14 pb-20 text-center relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary-foreground/5" />
        <div className="relative z-10">
          <div className="w-20 h-20 rounded-3xl bg-primary-foreground/15 backdrop-blur-sm flex items-center justify-center mx-auto mb-4 animate-bounce-in"
               style={{ boxShadow: '0 8px 32px rgba(0,0,0,.15)' }}>
            <img src={logoImg} alt="AT-TAUFIQ" className="w-16 h-16 object-contain" />
          </div>
          <h1 className="text-xl font-black text-primary-foreground tracking-tight flex items-center justify-center gap-2">
            Verifikasi OTP <ShieldCheck className="w-5 h-5 text-accent" />
          </h1>
          <div className="flex items-center justify-center gap-1.5 mt-2">
            <MessageCircle className="w-3.5 h-3.5 text-primary-foreground/50" />
            <p className="text-primary-foreground/50 text-xs font-medium">Kode dikirim ke {noWa || 'WhatsApp'}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-background px-5 -mt-10 rounded-t-[2rem] pt-10 pb-8 flex flex-col items-center relative z-20"
           style={{ boxShadow: '0 -4px 20px rgba(0,0,0,.05)' }}>
        <div className="flex gap-3.5 mb-8 stagger-children">
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={inputRefs[i]}
              className={`w-16 h-16 text-center text-2xl font-black rounded-2xl bg-card border-2 transition-all duration-300 focus:outline-none
                         ${digit ? 'border-primary bg-primary/5 scale-105' : 'border-border'}
                         focus:border-primary focus:ring-[3px] focus:ring-primary/15 focus:scale-105`}
              style={{ boxShadow: digit ? 'var(--shadow-elevated)' : 'var(--shadow-card)' }}
              type="text" inputMode="numeric" maxLength={1}
              value={digit}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
            />
          ))}
        </div>

        <div className="w-full space-y-3">
          <button className="sanfiq-btn-primary flex items-center justify-center gap-2" disabled={loading} onClick={handleVerify}>
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                <span>Memverifikasi...</span>
              </div>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Verifikasi</span>
              </>
            )}
          </button>
          <button className="sanfiq-btn-secondary flex items-center justify-center gap-2" onClick={handleResend}>
            <RefreshCw className="w-4 h-4" />
            <span>Kirim Ulang OTP</span>
          </button>
        </div>

        <div className="text-center mt-10">
          <p className="text-[10px] text-muted-foreground/40 font-medium">©Copyright 2026 By Sekretaris Ganteng</p>
        </div>
      </div>
    </div>
  );
};

export default VerifyOTP;
