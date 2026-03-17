import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { Keuangan } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, TrendingUp, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';

const FinancePage: React.FC = () => {
  const { profile } = useAuthStore();
  const [records, setRecords] = useState<Keuangan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [type, setType] = useState<'masuk' | 'keluar'>('masuk');
  const [nominal, setNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');

  useEffect(() => { fetchRecords(); }, []);

  const fetchRecords = async () => {
    const { data } = await supabase.from('keuangan').select('*').order('tanggal', { ascending: false });
    setRecords((data || []) as Keuangan[]);
    setLoading(false);
  };

  const addRecord = async () => {
    if (!nominal) { toast.error('Masukkan nominal'); return; }
    const { error } = await supabase.from('keuangan').insert({
      type, nominal: Number(nominal), keterangan, created_by: profile?.id,
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Transaksi dicatat');
    setShowAdd(false); setNominal(''); setKeterangan(''); fetchRecords();
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Keuangan</h1>
        <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
          <Plus className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>

      {records.length === 0 ? (
        <EmptyState title="Belum ada transaksi" />
      ) : (
        records.map(r => (
          <div key={r.id} className="sanfiq-card flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${r.type === 'masuk' ? 'bg-primary/10' : 'bg-destructive/10'}`}>
              {r.type === 'masuk' ? <TrendingUp className="w-5 h-5 text-primary" /> : <TrendingDown className="w-5 h-5 text-destructive" />}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">{r.keterangan || (r.type === 'masuk' ? 'Pemasukan' : 'Pengeluaran')}</p>
              <p className="text-xs text-muted-foreground">{r.tanggal}</p>
            </div>
            <p className={`text-sm font-bold ${r.type === 'masuk' ? 'text-primary' : 'text-destructive'}`}>
              {r.type === 'masuk' ? '+' : '-'}Rp{Number(r.nominal).toLocaleString('id-ID')}
            </p>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tambah Transaksi">
        <div className="space-y-4">
          <div className="flex gap-2">
            <button className={`flex-1 py-3 rounded-2xl font-bold text-sm ${type === 'masuk' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`} onClick={() => setType('masuk')}>Masuk</button>
            <button className={`flex-1 py-3 rounded-2xl font-bold text-sm ${type === 'keluar' ? 'bg-destructive text-destructive-foreground' : 'bg-muted text-foreground'}`} onClick={() => setType('keluar')}>Keluar</button>
          </div>
          <input className="sanfiq-input" type="number" placeholder="Nominal" value={nominal} onChange={e => setNominal(e.target.value)} />
          <input className="sanfiq-input" placeholder="Keterangan" value={keterangan} onChange={e => setKeterangan(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={addRecord}>Simpan</button>
        </div>
      </Modal>
    </div>
  );
};

export default FinancePage;
