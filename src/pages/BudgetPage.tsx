import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import Modal from '@/components/Modal';
import RealisasiModal from '@/components/RealisasiModal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Target, Calendar, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

interface Anggaran {
  id: string;
  nama: string;
  nominal: number;
  deadline?: string;
  target?: string;
  terealisasi: number;
  status: 'AKTIF' | 'SELESAI' | 'BATAL';
  created_at: string;
}

const BudgetPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [items, setItems] = useState<Anggaran[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState<Anggaran | null>(null);
  const [showDelete, setShowDelete] = useState<Anggaran | null>(null);
  const [showRealisasi, setShowRealisasi] = useState<Anggaran | null>(null);
  const [nama, setNama] = useState('');
  const [nominal, setNominal] = useState('');
  const [deadline, setDeadline] = useState('');
  const [target, setTarget] = useState('');

  useEffect(() => { fetchItems(); }, []);

  const fetchItems = async () => {
    const { data } = await supabase.from('anggaran').select('*').order('created_at', { ascending: false });
    setItems((data || []) as Anggaran[]);
    setLoading(false);
  };

  const resetForm = () => {
    setNama(''); setNominal(''); setDeadline(''); setTarget('');
  };

  const addItem = async () => {
    if (!nama || !nominal) { toast.error('Nama dan nominal wajib diisi'); return; }
    const { error } = await supabase.from('anggaran').insert({
      nama, nominal: Number(nominal), deadline: deadline || null, target: target || null,
      created_by: profile?.id,
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Anggaran ditambahkan');
    setShowAdd(false); resetForm(); fetchItems();
  };

  const updateItem = async () => {
    if (!showEdit || !nama || !nominal) return;
    const { error } = await supabase.from('anggaran').update({
      nama, nominal: Number(nominal), deadline: deadline || null, target: target || null,
    }).eq('id', showEdit.id);
    if (error) { toast.error(error.message); return; }
    toast.success('Anggaran diupdate');
    setShowEdit(null); resetForm(); fetchItems();
  };

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('anggaran').update({ status }).eq('id', id);
    toast.success('Status diupdate');
    fetchItems();
  };

  const updateRealisasi = async (id: string, amount: number) => {
    await supabase.from('anggaran').update({ terealisasi: amount }).eq('id', id);
    toast.success('Realisasi diupdate');
    fetchItems();
  };

  const deleteItem = async () => {
    if (!showDelete) return;
    await supabase.from('anggaran').delete().eq('id', showDelete.id);
    toast.success('Anggaran dihapus');
    setShowDelete(null); fetchItems();
  };

  const openEdit = (item: Anggaran) => {
    setShowEdit(item);
    setNama(item.nama);
    setNominal(String(item.nominal));
    setDeadline(item.deadline || '');
    setTarget(item.target || '');
  };

  const totalAnggaran = items.filter(i => i.status === 'AKTIF').reduce((a, b) => a + Number(b.nominal), 0);
  const totalRealisasi = items.filter(i => i.status === 'AKTIF').reduce((a, b) => a + Number(b.terealisasi), 0);

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Anggaran</h1>
        <button onClick={() => { resetForm(); setShowAdd(true); }} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
          <Plus className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="sanfiq-card text-center">
          <p className="text-xs text-muted-foreground">Total Anggaran</p>
          <p className="text-lg font-extrabold text-foreground">Rp{totalAnggaran.toLocaleString('id-ID')}</p>
        </div>
        <div className="sanfiq-card text-center">
          <p className="text-xs text-muted-foreground">Terealisasi</p>
          <p className="text-lg font-extrabold text-primary">Rp{totalRealisasi.toLocaleString('id-ID')}</p>
        </div>
      </div>

      {/* Progress bar */}
      {totalAnggaran > 0 && (
        <div className="sanfiq-card mb-4">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">Progress Realisasi</span>
            <span className="font-bold text-primary">{Math.round((totalRealisasi / totalAnggaran) * 100)}%</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (totalRealisasi / totalAnggaran) * 100)}%` }} />
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState title="Belum ada anggaran" description="Buat anggaran pertama" />
      ) : (
        items.map(item => {
          const progress = item.nominal > 0 ? Math.min(100, (Number(item.terealisasi) / Number(item.nominal)) * 100) : 0;
          return (
            <div key={item.id} className="sanfiq-card">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary" />
                  <div>
                    <p className="text-sm font-bold text-foreground">{item.nama}</p>
                    {item.target && <p className="text-xs text-muted-foreground">Target: {item.target}</p>}
                  </div>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  item.status === 'AKTIF' ? 'bg-primary/10 text-primary' :
                  item.status === 'SELESAI' ? 'bg-secondary/10 text-secondary' : 'bg-destructive/10 text-destructive'
                }`}>{item.status}</span>
              </div>

              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Rp{Number(item.terealisasi).toLocaleString('id-ID')} / Rp{Number(item.nominal).toLocaleString('id-ID')}</span>
                <span className="font-bold text-primary">{Math.round(progress)}%</span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-2">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>

              {item.deadline && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                  <Calendar className="w-3 h-3" />
                  <span>Deadline: {format(new Date(item.deadline), 'dd MMM yyyy', { locale: localeId })}</span>
                </div>
              )}

              {item.status === 'AKTIF' && (
                <div className="flex gap-2 mt-2">
                  <button className="flex-1 py-2 rounded-xl bg-muted text-foreground text-xs font-bold" onClick={() => openEdit(item)}>
                    <Edit2 className="w-3 h-3 inline mr-1" />Edit
                  </button>
                  <button className="flex-1 py-2 rounded-xl bg-primary/10 text-primary text-xs font-bold" onClick={() => setShowRealisasi(item)}>Update Realisasi</button>
                  <button className="flex-1 py-2 rounded-xl bg-secondary text-secondary-foreground text-xs font-bold" onClick={() => updateStatus(item.id, 'SELESAI')}>Selesai</button>
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Add Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Buat Anggaran">
        <div className="space-y-4">
          <div>
            <label className="sanfiq-label">Nama Anggaran</label>
            <input className="sanfiq-input" placeholder="cth: Renovasi Asrama" value={nama} onChange={e => setNama(e.target.value)} />
          </div>
          <div>
            <label className="sanfiq-label">Nominal (Rp)</label>
            <input className="sanfiq-input" type="number" placeholder="1000000" value={nominal} onChange={e => setNominal(e.target.value)} />
          </div>
          <div>
            <label className="sanfiq-label">Deadline</label>
            <input className="sanfiq-input" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
          </div>
          <div>
            <label className="sanfiq-label">Target / Tujuan</label>
            <input className="sanfiq-input" placeholder="cth: Asrama Lantai 2" value={target} onChange={e => setTarget(e.target.value)} />
          </div>
          <button className="sanfiq-btn-primary" onClick={addItem}>Simpan</button>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal open={!!showEdit} onClose={() => { setShowEdit(null); resetForm(); }} title="Edit Anggaran">
        <div className="space-y-4">
          <input className="sanfiq-input" placeholder="Nama Anggaran" value={nama} onChange={e => setNama(e.target.value)} />
          <input className="sanfiq-input" type="number" placeholder="Nominal" value={nominal} onChange={e => setNominal(e.target.value)} />
          <input className="sanfiq-input" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
          <input className="sanfiq-input" placeholder="Target" value={target} onChange={e => setTarget(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={updateItem}>Update</button>
        </div>
      </Modal>

      {/* Delete confirm */}
      <Modal open={!!showDelete} onClose={() => setShowDelete(null)} title="Hapus Anggaran?">
        <p className="text-sm text-muted-foreground mb-4">Yakin ingin menghapus anggaran "{showDelete?.nama}"?</p>
        <div className="flex gap-2">
          <button className="flex-1 sanfiq-btn-secondary" onClick={() => setShowDelete(null)}>Batal</button>
          <button className="flex-1 py-4 rounded-2xl bg-destructive text-destructive-foreground font-bold" onClick={deleteItem}>Hapus</button>
        </div>
      </Modal>

      {/* Realisasi Modal */}
      <RealisasiModal
        open={!!showRealisasi}
        onClose={() => setShowRealisasi(null)}
        currentAmount={Number(showRealisasi?.terealisasi || 0)}
        onSave={(amount) => showRealisasi && updateRealisasi(showRealisasi.id, amount)}
      />
    </div>
  );
};

export default BudgetPage;
