import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Kesehatan } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Heart, Download } from 'lucide-react';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const HealthPage: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [santriList, setSantriList] = useState<any[]>([]);
  const [santriId, setSantriId] = useState('');
  const [status, setStatus] = useState<'sakit' | 'sembuh'>('sakit');
  const [keterangan, setKeterangan] = useState('');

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

  const addRecord = async () => {
    if (!santriId) { toast.error('Pilih santri'); return; }
    const { error } = await supabase.from('kesehatan').insert({ santri_id: santriId, status, keterangan });
    if (error) { toast.error(error.message); return; }
    toast.success('Data kesehatan dicatat');
    setShowAdd(false); setSantriId(''); setKeterangan(''); fetchRecords();
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text('LAPORAN KESEHATAN SANTRI - Pesantren AT-TAUFIQ', 14, 20);
    const tableData = records.map(r => [r.tanggal, r.santri?.nama || '-', r.status, r.keterangan || '-']);
    (doc as any).autoTable({ head: [['Tanggal', 'Nama', 'Status', 'Keterangan']], body: tableData, startY: 30 });
    doc.save('laporan-kesehatan.pdf');
    toast.success('PDF didownload');
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Kesehatan</h1>
        <div className="flex gap-2">
          <button onClick={exportPDF} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"><Download className="w-5 h-5" /></button>
          <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center"><Plus className="w-5 h-5 text-primary-foreground" /></button>
        </div>
      </div>

      {records.length === 0 ? (
        <EmptyState title="Belum ada data" />
      ) : (
        records.map(r => (
          <div key={r.id} className="sanfiq-card flex items-center gap-3">
            <Heart className={`w-5 h-5 ${r.status === 'sakit' ? 'text-destructive' : 'text-primary'}`} />
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">{r.santri?.nama || '-'}</p>
              <p className="text-xs text-muted-foreground">{r.keterangan || '-'}</p>
            </div>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${r.status === 'sakit' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>{r.status}</span>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Catat Kesehatan">
        <div className="space-y-4">
          <select className="sanfiq-input" value={santriId} onChange={e => setSantriId(e.target.value)}>
            <option value="">Pilih Santri</option>
            {santriList.map(s => <option key={s.id} value={s.id}>{s.nama}</option>)}
          </select>
          <div className="flex gap-2">
            <button className={`flex-1 py-3 rounded-2xl font-bold text-sm ${status === 'sakit' ? 'bg-destructive text-destructive-foreground' : 'bg-muted text-foreground'}`} onClick={() => setStatus('sakit')}>Sakit</button>
            <button className={`flex-1 py-3 rounded-2xl font-bold text-sm ${status === 'sembuh' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`} onClick={() => setStatus('sembuh')}>Sembuh</button>
          </div>
          <textarea className="sanfiq-input min-h-[80px]" placeholder="Keterangan" value={keterangan} onChange={e => setKeterangan(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={addRecord}>Simpan</button>
        </div>
      </Modal>
    </div>
  );
};

export default HealthPage;
