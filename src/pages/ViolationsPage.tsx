import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Pelanggaran } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const ViolationsPage: React.FC = () => {
  const [violations, setViolations] = useState<Pelanggaran[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [santriList, setSantriList] = useState<any[]>([]);
  const [santriId, setSantriId] = useState('');
  const [jenis, setJenis] = useState('');
  const [poin, setPoin] = useState('');
  const [tindakan, setTindakan] = useState('');

  useEffect(() => { fetchViolations(); fetchSantri(); }, []);

  const fetchViolations = async () => {
    const { data } = await supabase.from('pelanggaran').select('*, santri(nama, nis)').order('tanggal', { ascending: false });
    setViolations((data || []) as any[]);
    setLoading(false);
  };

  const fetchSantri = async () => {
    const { data } = await supabase.from('santri').select('id, nama, nis');
    setSantriList(data || []);
  };

  const addViolation = async () => {
    if (!santriId || !jenis || !poin) { toast.error('Isi semua field'); return; }
    const { error } = await supabase.from('pelanggaran').insert({ santri_id: santriId, jenis, poin: Number(poin), tindakan });
    if (error) { toast.error(error.message); return; }
    const santri = santriList.find(s => s.id === santriId);
    await supabase.from('notifications').insert({ title: 'Pelanggaran Baru', message: `${santri?.nama}: ${jenis} (${poin} poin)`, target_role: 'KETUA_SANTRI' });
    toast.success('Pelanggaran dicatat');
    setShowAdd(false); setSantriId(''); setJenis(''); setPoin(''); setTindakan(''); fetchViolations();
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Pelanggaran</h1>
        <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
          <Plus className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>

      {violations.length === 0 ? (
        <EmptyState title="Belum ada pelanggaran" />
      ) : (
        violations.map(v => (
          <div key={v.id} className="sanfiq-card">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-accent mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">{(v as any).santri?.nama || '-'}</p>
                <p className="text-xs text-muted-foreground">{v.jenis} · {v.poin} poin</p>
                {v.tindakan && <p className="text-xs text-primary mt-1">Tindakan: {v.tindakan}</p>}
              </div>
              <span className="text-xs text-muted-foreground">{v.tanggal}</span>
            </div>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Catat Pelanggaran">
        <div className="space-y-4">
          <select className="sanfiq-input" value={santriId} onChange={e => setSantriId(e.target.value)}>
            <option value="">Pilih Santri</option>
            {santriList.map(s => <option key={s.id} value={s.id}>{s.nama}</option>)}
          </select>
          <input className="sanfiq-input" placeholder="Jenis Pelanggaran" value={jenis} onChange={e => setJenis(e.target.value)} />
          <input className="sanfiq-input" type="number" placeholder="Poin" value={poin} onChange={e => setPoin(e.target.value)} />
          <input className="sanfiq-input" placeholder="Tindakan" value={tindakan} onChange={e => setTindakan(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={addViolation}>Simpan</button>
        </div>
      </Modal>
    </div>
  );
};

export default ViolationsPage;
