import React, { useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { supabase } from '@/lib/supabase';
import { ROLE_LABELS } from '@/types';
import { User, Phone, Shield, Lock, LogOut, Edit3, ChevronRight, Award, Heart, Info } from 'lucide-react';
import Modal from '@/components/Modal';
import { toast } from 'sonner';
import { sounds } from '@/utils/sounds';
import logoImg from '@/assets/logo-attaufiq.png';

const ProfilePage: React.FC = () => {
  const { profile, signOut, fetchProfile } = useAuthStore();
  const [showEditName, setShowEditName] = useState(false);
  const [showChangePw, setShowChangePw] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [newNama, setNewNama] = useState(profile?.nama || '');
  const [newPw, setNewPw] = useState('');

  const updateName = async () => {
    if (!newNama.trim()) { sounds.error(); toast.error('Nama tidak boleh kosong'); return; }
    const { error } = await supabase.from('profiles').update({ nama: newNama }).eq('id', profile!.id);
    if (error) { toast.error(error.message); return; }
    sounds.success();
    toast.success('Nama berhasil diupdate 🎉');
    setShowEditName(false);
    fetchProfile(profile!.id);
  };

  const changePassword = async () => {
    if (!newPw || newPw.length < 6) { sounds.error(); toast.error('Password baru minimal 6 karakter'); return; }
    const { error } = await supabase.auth.updateUser({ password: newPw });
    if (error) { toast.error(error.message); return; }
    sounds.success();
    toast.success('Password berhasil diubah 🔒');
    setShowChangePw(false);
    setNewPw('');
  };

  if (!profile) return null;

  return (
    <div className="stagger-children">
      {/* Profile card */}
      <div className="sanfiq-card-elevated text-center py-8 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary/5" />
        <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-primary/5" />
        <div className="relative z-10">
          <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto mb-4 animate-bounce-in"
               style={{ boxShadow: 'var(--shadow-glow)' }}>
            <User className="w-12 h-12 text-primary" />
          </div>
          <h2 className="text-xl font-black text-foreground">{profile.nama}</h2>
          <div className="inline-flex items-center gap-1.5 mt-2 px-4 py-1.5 rounded-full bg-primary/10">
            <Award className="w-3.5 h-3.5 text-primary" />
            <span className="text-primary text-xs font-bold">{ROLE_LABELS[profile.role]}</span>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="sanfiq-card">
        <div className="flex items-center gap-3 py-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Phone className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-[10px] text-muted-foreground font-medium">Nomor WhatsApp</p>
            <p className="text-sm font-bold text-foreground">{profile.no_wa}</p>
          </div>
        </div>
        <div className="border-t border-border" />
        <div className="flex items-center gap-3 py-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-[10px] text-muted-foreground font-medium">Status Akun</p>
            <p className="text-sm font-bold text-primary flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              {profile.is_active ? 'Aktif' : 'Tidak Aktif'}
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        <button className="sanfiq-card flex items-center gap-3 w-full text-left transition-all active:scale-[0.98]" 
                onClick={() => { setNewNama(profile.nama); setShowEditName(true); sounds.tap(); }}>
          <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Edit3 className="w-5 h-5 text-primary" />
          </div>
          <span className="text-sm font-bold text-foreground flex-1">Edit Nama</span>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
        <button className="sanfiq-card flex items-center gap-3 w-full text-left transition-all active:scale-[0.98]" 
                onClick={() => { setShowChangePw(true); sounds.tap(); }}>
          <div className="w-10 h-10 rounded-2xl bg-accent/15 flex items-center justify-center">
            <Lock className="w-5 h-5 text-accent" />
          </div>
          <span className="text-sm font-bold text-foreground flex-1">Ganti Password</span>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
        <button className="sanfiq-card flex items-center gap-3 w-full text-left transition-all active:scale-[0.98]" 
                onClick={() => { setShowLogout(true); sounds.tap(); }}>
          <div className="w-10 h-10 rounded-2xl bg-destructive/10 flex items-center justify-center">
            <LogOut className="w-5 h-5 text-destructive" />
          </div>
          <span className="text-sm font-bold text-destructive flex-1">Keluar</span>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      {/* About */}
      <div className="text-center mt-8 mb-4 space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto">
          <img src={logoImg} alt="AT-TAUFIQ" className="w-8 h-8 object-contain opacity-40" />
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground/50 font-bold">PENGURUS SANFIQ v1.0</p>
          <p className="text-[10px] text-muted-foreground/40 flex items-center justify-center gap-1">
            <Heart className="w-2.5 h-2.5" /> Pesantren AT-TAUFIQ
          </p>
        </div>
        <p className="text-[10px] text-muted-foreground/30 font-medium">©Copyright 2026 By Sekretaris Ganteng</p>
      </div>

      {/* Modals */}
      <Modal open={showEditName} onClose={() => setShowEditName(false)} title="Edit Nama">
        <div className="space-y-4">
          <input className="sanfiq-input" value={newNama} onChange={e => setNewNama(e.target.value)} placeholder="Nama lengkap" />
          <button className="sanfiq-btn-primary flex items-center justify-center gap-2" onClick={updateName}>
            <Edit3 className="w-4 h-4" /> Simpan
          </button>
        </div>
      </Modal>

      <Modal open={showChangePw} onClose={() => setShowChangePw(false)} title="Ganti Password">
        <div className="space-y-4">
          <input className="sanfiq-input" type="password" placeholder="Password baru (min 6 karakter)" value={newPw} onChange={e => setNewPw(e.target.value)} />
          <button className="sanfiq-btn-primary flex items-center justify-center gap-2" onClick={changePassword}>
            <Lock className="w-4 h-4" /> Ganti Password
          </button>
        </div>
      </Modal>

      <Modal open={showLogout} onClose={() => setShowLogout(false)} title="Keluar dari Akun?">
        <p className="text-sm text-muted-foreground mb-5">Apakah Anda yakin ingin keluar? Anda harus login kembali untuk mengakses aplikasi.</p>
        <div className="flex gap-3">
          <button className="flex-1 sanfiq-btn-secondary" onClick={() => setShowLogout(false)}>Batal</button>
          <button className="flex-1 py-4 rounded-2xl bg-destructive text-destructive-foreground font-bold text-sm transition-all active:scale-[0.97] flex items-center justify-center gap-2" 
                  onClick={() => { sounds.slide(); signOut(); }}>
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default ProfilePage;
