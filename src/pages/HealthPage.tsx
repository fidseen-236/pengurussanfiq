import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Kesehatan } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Heart, Download, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { createPDF, addTable, savePDF } from '@/utils/pdfHelper';

const HealthPage: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [santriList, setSantriList] = useState<any[]>([]);
  const [santriId, setSantriId] = useState('');
  const [status, setStatus] = useState<'sakit' | 'sembuh'>('sakit');
  const [keterangan, setKeterangan] = useState('');
  const [editing, setEditing] = useState<any>(null);

  useEffect(() => { fetchRecords(); fetchSantri(); }, []);

  const fetchRecords = async () => {
    const { data } = await supabase.from('kesehatan').select('*, santri(nama, nis)').order('tanggal', { ascending: false });
    setRecords(data || []);
    setLoading(false);
  };

  const fetchSantri = async () => {
    const { data } = await supabase.from('santri').select('id, nama, nis');
    setSantriList(data || []);
  };

  const resetForm = () => { setSantriId(''); setStatus('sakit'); setKeterangan(''); setEditing(null); };

  const saveRecord = async () => {
    if (!santriId) { toast.error('Pilih santri'); return; }
    if (editing) {
      await supabase.from('kesehatan').update({ santri_id: santriId, status, keterangan }).eq('id', editing.id);
      toast.success('Data diupdate');
    } else {
      await supabase.from('kesehatan').insert({ santri_id: santriId, status, keterangan });
      toast.success('Data kesehatan dicatat');
    }
    setShowAdd(false); resetForm(); fetchRecords();
  };

  const deleteRecord = async (id: string) => {
    await supabase.from('kesehatan').delete().eq('id', id);
    toast.success('Data dihapus');
    fetchRecords();
  };

  const exportPDF = () => {
    const doc = createPDF('LAPORAN KESEHATAN SANTRI', 'Pesantren AT-TAUFIQ');
    addTable(doc, [['Tanggal', 'Nama', 'NIS', 'Status', 'Keterangan']], records.map(r => [r.tanggal, r.santri?.nama || '-', r.santri?.nis || '-', r.status, r.keterangan || '-']));
    
    const sakitCount = records.filter(r => r.status === 'sakit').length;
    const sembuhCount = records.filter(r => r.status === 'sembuh').length;
    const finalY = (doc as any).lastAutoTable?.finalY || 40;
    doc.text(`Rekap: Sakit ${sakitCount} | Sembuh ${sembuhCount}`, 14, finalY + 10);
    
    savePDF(doc, 'laporan-kesehatan.pdf');
    toast.success('PDF didownload');
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-extrabold text-foreground">Kesehatan</h1>
        <div className="flex gap-2">
          <button onClick={exportPDF} className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center"><Download className="w-4 h-4" /></button>
          <button onClick={() => { resetForm(); setShowAdd(true); }} className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><Plus className="w-4 h-4 text-primary-foreground" /></button>
        </div>
      </div>

      {/* Rekap */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="sanfiq-card text-center">
          <p className="text-xl font-bold text-destructive">{records.filter(r => r.status === 'sakit').length}</p>
          <p className="text-[10px] text-muted-foreground">Sedang Sakit</p>
        </div>
        <div className="sanfiq-card text-center">
          <p className="text-xl font-bold text-primary">{records.filter(r => r.status === 'sembuh').length}</p>
          <p className="text-[10px] text-muted-foreground">Sudah Sembuh</p>
        </div>
      </div>

      {records.length === 0 ? <EmptyState title="Belum ada data" /> : (
        records.map(r => (
          <div key={r.id} className="sanfiq-card flex items-center gap-3">
            <Heart className={`w-4 h-4 ${r.status === 'sakit' ? 'text-destructive' : 'text-primary'}`} />
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">{r.santri?.nama || '-'}</p>
              <p className="text-xs text-muted-foreground">{r.keterangan || '-'} · {r.tanggal}</p>
            </div>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${r.status === 'sakit' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>{r.status}</span>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); resetForm(); }} title={editing ? 'Edit Data' : 'Catat Kesehatan'}>
        <div className="space-y-3">
          <select className="sanfiq-input" value={santriId} onChange={e => setSantriId(e.target.value)}>
            <option value="">Pilih Santri</option>
            {santriList.map(s => <option key={s.id} value={s.id}>{s.nama}</option>)}
          </select>
          <div className="flex gap-2">
            <button className={`flex-1 py-2.5 rounded-xl font-bold text-xs ${status === 'sakit' ? 'bg-destructive text-destructive-foreground' : 'bg-muted text-foreground'}`} onClick={() => setStatus('sakit')}>Sakit</button>
            <button className={`flex-1 py-2.5 rounded-xl font-bold text-xs ${status === 'sembuh' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`} onClick={() => setStatus('sembuh')}>Sembuh</button>
          </div>
          <textarea className="sanfiq-input min-h-[80px]" placeholder="Keterangan" value={keterangan} onChange={e => setKeterangan(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={saveRecord}>{editing ? 'Update' : 'Simpan'}</button>
        </div>
      </Modal>
    </div>
  );
};

export default HealthPage;
