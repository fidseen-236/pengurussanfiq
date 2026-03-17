import React, { useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { supabase } from '@/lib/supabase';
import { ROLE_LABELS } from '@/types';
import { User, Phone, Shield, Lock, LogOut } from 'lucide-react';
import Modal from '@/components/Modal';
import { toast } from 'sonner';
import logoImg from '@/assets/logo-attaufiq.png';

const ProfilePage: React.FC = () => {
  const { profile, signOut, fetchProfile } = useAuthStore();
  const [showEditName, setShowEditName] = useState(false);
  const [showChangePw, setShowChangePw] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [newNama, setNewNama] = useState(profile?.nama || '');
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');

  const updateName = async () => {
    if (!newNama.trim()) { toast.error('Nama tidak boleh kosong'); return; }
    const { error } = await supabase.from('profiles').update({ nama: newNama }).eq('id', profile!.id);
    if (error) { toast.error(error.message); return; }
    toast.success('Nama berhasil diupdate');
    setShowEditName(false);
    fetchProfile(profile!.id);
  };

  const changePassword = async () => {
    if (!newPw || newPw.length < 6) { toast.error('Password baru minimal 6 karakter'); return; }
    const { error } = await supabase.auth.updateUser({ password: newPw });
    if (error) { toast.error(error.message); return; }
    toast.success('Password berhasil diubah');
    setShowChangePw(false);
    setOldPw(''); setNewPw('');
  };

  if (!profile) return null;

  return (
    <div>
      {/* Profile card */}
      <div className="sanfiq-card-elevated text-center py-6">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
          <User className="w-10 h-10 text-primary" />
        </div>
        <h2 className="text-lg font-bold text-foreground">{profile.nama}</h2>
        <span className="inline-block mt-1 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
          {ROLE_LABELS[profile.role]}
        </span>
      </div>

      {/* Info */}
      <div className="sanfiq-card">
        <div className="flex items-center gap-3 py-2">
          <Phone className="w-4 h-4 text-primary" />
          <div>
            <p className="text-[10px] text-muted-foreground">Nomor WhatsApp</p>
            <p className="text-sm font-semibold text-foreground">{profile.no_wa}</p>
          </div>
        </div>
        <div className="border-t border-border my-1" />
        <div className="flex items-center gap-3 py-2">
          <Shield className="w-4 h-4 text-primary" />
          <div>
            <p className="text-[10px] text-muted-foreground">Status</p>
            <p className="text-sm font-semibold text-primary">{profile.is_active ? 'Aktif' : 'Tidak Aktif'}</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        <button className="sanfiq-card flex items-center gap-3 w-full text-left" onClick={() => { setNewNama(profile.nama); setShowEditName(true); }}>
          <User className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground flex-1">Edit Nama</span>
          <span className="text-muted-foreground text-xs">›</span>
        </button>
        <button className="sanfiq-card flex items-center gap-3 w-full text-left" onClick={() => setShowChangePw(true)}>
          <Lock className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground flex-1">Ganti Password</span>
          <span className="text-muted-foreground text-xs">›</span>
        </button>
        <button className="sanfiq-card flex items-center gap-3 w-full text-left" onClick={() => setShowLogout(true)}>
          <LogOut className="w-4 h-4 text-destructive" />
          <span className="text-sm font-semibold text-destructive flex-1">Keluar</span>
          <span className="text-muted-foreground text-xs">›</span>
        </button>
      </div>

      {/* About */}
      <div className="text-center mt-6 mb-4">
        <img src={logoImg} alt="AT-TAUFIQ" className="w-10 h-10 object-contain mx-auto mb-1 opacity-50" />
        <p className="text-[10px] text-muted-foreground">PENGURUS SANFIQ v1.0</p>
        <p className="text-[10px] text-muted-foreground">Pesantren AT-TAUFIQ</p>
      </div>

      {/* Edit Name Modal */}
      <Modal open={showEditName} onClose={() => setShowEditName(false)} title="Edit Nama">
        <div className="space-y-4">
          <input className="sanfiq-input" value={newNama} onChange={e => setNewNama(e.target.value)} placeholder="Nama lengkap" />
          <button className="sanfiq-btn-primary" onClick={updateName}>Simpan</button>
        </div>
      </Modal>

      {/* Change Password Modal */}
      <Modal open={showChangePw} onClose={() => setShowChangePw(false)} title="Ganti Password">
        <div className="space-y-4">
          <input className="sanfiq-input" type="password" placeholder="Password baru (min 6 karakter)" value={newPw} onChange={e => setNewPw(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={changePassword}>Ganti Password</button>
        </div>
      </Modal>

      {/* Logout Confirm */}
      <Modal open={showLogout} onClose={() => setShowLogout(false)} title="Keluar?">
        <p className="text-sm text-muted-foreground mb-4">Apakah Anda yakin ingin keluar dari akun ini?</p>
        <div className="flex gap-2">
          <button className="flex-1 sanfiq-btn-secondary" onClick={() => setShowLogout(false)}>Batal</button>
          <button className="flex-1 py-3.5 rounded-2xl bg-destructive text-destructive-foreground font-bold text-sm" onClick={signOut}>Keluar</button>
        </div>
      </Modal>
    </div>
  );
};

export default ProfilePage;
