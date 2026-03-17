import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

const VerifyOTP: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { noWa, userId } = (location.state as any) || {};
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
    if (value && index < 3) {
      inputRefs[index + 1].current?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 4) {
      toast.error('Masukkan 4 digit kode OTP');
      return;
    }
    setLoading(true);
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('otp_code')
        .eq('no_wa', noWa)
        .single();
      
      if (error) throw error;
      if (profile?.otp_code !== code) {
        toast.error('Kode OTP salah');
        setLoading(false);
        return;
      }

      await supabase.from('profiles').update({ is_active: true, otp_code: null }).eq('no_wa', noWa);
      toast.success('Verifikasi berhasil! Silakan login.');
      navigate('/login');
    } catch (err: any) {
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
            message: `Kode OTP PENGURUS SANFIQ: ${otpCode}. JANGAN BERIKAN KODE INI KEPADA SIAPAPUN.`,
          }),
        });
      } catch {}
      toast.success('OTP baru telah dikirim');
    } catch {
      toast.error('Gagal mengirim ulang OTP');
    }
  };

  return (
    <div className="min-h-dvh bg-background flex flex-col items-center px-5 py-8">
      <div className="mb-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mb-4 mx-auto">
          <span className="text-primary-foreground font-extrabold text-xl">PS</span>
        </div>
        <h1 className="text-2xl font-extrabold text-foreground">Verifikasi OTP</h1>
        <p className="text-muted-foreground text-sm mt-1">Kode dikirim ke {noWa || 'WhatsApp Anda'}</p>
      </div>

      <div className="flex gap-3 mb-8">
        {otp.map((digit, i) => (
          <input
            key={i}
            ref={inputRefs[i]}
            className="w-16 h-16 text-center text-2xl font-bold rounded-2xl bg-card border-2 border-border focus:border-primary focus:outline-none transition-colors"
            style={{ boxShadow: 'var(--shadow-card)' }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
          />
        ))}
      </div>

      <div className="w-full space-y-3">
        <button className="sanfiq-btn-primary" disabled={loading} onClick={handleVerify}>
          {loading ? 'Memverifikasi...' : 'Verifikasi'}
        </button>
        <button className="sanfiq-btn-secondary" onClick={handleResend}>
          Kirim Ulang OTP
        </button>
      </div>
    </div>
  );
};

export default VerifyOTP;
