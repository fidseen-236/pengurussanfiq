import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Profile, UserRole, ROLE_LABELS } from '@/types';
import Modal from '@/components/Modal';
import { SkeletonList } from '@/components/SkeletonCard';
import { Edit2, Trash2, Ban, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const AccountsPage: React.FC = () => {
  const [accounts, setAccounts] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState<Profile | null>(null);
  const [editNama, setEditNama] = useState('');
  const [showDelete, setShowDelete] = useState<Profile | null>(null);

  useEffect(() => { fetchAccounts(); }, []);

  const fetchAccounts = async () => {
    const { data } = await supabase.from('profiles').select('*').order('nama');
    setAccounts((data || []) as Profile[]);
    setLoading(false);
  };

  const updateAccount = async () => {
    if (!showEdit || !editNama) return;
    await supabase.from('profiles').update({ nama: editNama }).eq('id', showEdit.id);
    toast.success('Akun diupdate');
    setShowEdit(null); fetchAccounts();
  };

  const toggleActive = async (p: Profile) => {
    await supabase.from('profiles').update({ is_active: !p.is_active }).eq('id', p.id);
    toast.success(p.is_active ? 'Akun dinonaktifkan' : 'Akun diaktifkan');
    fetchAccounts();
  };

  const deleteAccount = async () => {
    if (!showDelete) return;
    await supabase.from('profiles').delete().eq('id', showDelete.id);
    toast.success('Akun dihapus');
    setShowDelete(null); fetchAccounts();
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <h1 className="text-xl font-extrabold text-foreground mb-4">Kelola Akun</h1>

      {accounts.map(a => (
        <div key={a.id} className="sanfiq-card">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${a.is_active ? 'bg-primary/10' : 'bg-destructive/10'}`}>
              <span className={`font-bold text-sm ${a.is_active ? 'text-primary' : 'text-destructive'}`}>{a.nama.charAt(0)}</span>
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">{a.nama}</p>
              <p className="text-xs text-muted-foreground">{ROLE_LABELS[a.role]} · {a.no_wa}</p>
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button className="flex-1 py-2 rounded-xl bg-muted text-foreground text-xs font-bold" onClick={() => { setShowEdit(a); setEditNama(a.nama); }}>
              <Edit2 className="w-3 h-3 inline mr-1" />Edit
            </button>
            <button className="flex-1 py-2 rounded-xl bg-muted text-foreground text-xs font-bold" onClick={() => toggleActive(a)}>
              {a.is_active ? <Ban className="w-3 h-3 inline mr-1" /> : <CheckCircle className="w-3 h-3 inline mr-1" />}
              {a.is_active ? 'Ban' : 'Aktifkan'}
            </button>
            <button className="py-2 px-3 rounded-xl bg-destructive/10 text-destructive text-xs font-bold" onClick={() => setShowDelete(a)}>
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      ))}

      <Modal open={!!showEdit} onClose={() => setShowEdit(null)} title="Edit Akun">
        <div className="space-y-4">
          <input className="sanfiq-input" value={editNama} onChange={e => setEditNama(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={updateAccount}>Simpan</button>
        </div>
      </Modal>

      <Modal open={!!showDelete} onClose={() => setShowDelete(null)} title="Hapus Akun?">
        <p className="text-sm text-muted-foreground mb-4">Apakah Anda yakin ingin menghapus akun {showDelete?.nama}?</p>
        <div className="flex gap-2">
          <button className="flex-1 sanfiq-btn-secondary" onClick={() => setShowDelete(null)}>Batal</button>
          <button className="flex-1 py-4 rounded-2xl bg-destructive text-destructive-foreground font-bold" onClick={deleteAccount}>Hapus</button>
        </div>
      </Modal>
    </div>
  );
};

export default AccountsPage;
