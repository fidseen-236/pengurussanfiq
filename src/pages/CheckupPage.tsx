import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Pemeriksaan } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Stethoscope, Download } from 'lucide-react';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const CheckupPage: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [santriList, setSantriList] = useState<any[]>([]);
  const [santriId, setSantriId] = useState('');
  const [bb, setBb] = useState('');
  const [tb, setTb] = useState('');
  const [tht, setTht] = useState('');
  const [vitaminC, setVitaminC] = useState(false);

  useEffect(() => { fetchRecords(); fetchSantri(); }, []);

  const fetchRecords = async () => {
    const { data } = await supabase.from('pemeriksaan').select('*, santri(nama, nis)').order('tanggal', { ascending: false });
    setRecords(data || []);
    setLoading(false);
  };

  const fetchSantri = async () => {
    const { data } = await supabase.from('santri').select('id, nama, nis');
    setSantriList(data || []);
  };

  const addRecord = async () => {
    if (!santriId) { toast.error('Pilih santri'); return; }
    const { error } = await supabase.from('pemeriksaan').insert({
      santri_id: santriId, bb: bb ? Number(bb) : null, tb: tb ? Number(tb) : null, tht, vitamin_c: vitaminC,
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Pemeriksaan dicatat');
    setShowAdd(false); setSantriId(''); setBb(''); setTb(''); setTht(''); setVitaminC(false); fetchRecords();
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text('LAPORAN PEMERIKSAAN KESEHATAN - Pesantren AT-TAUFIQ', 14, 20);
    const tableData = records.map(r => [r.tanggal, r.santri?.nama || '-', r.bb || '-', r.tb || '-', r.tht || '-', r.vitamin_c ? 'Ya' : 'Tidak']);
    (doc as any).autoTable({ head: [['Tanggal', 'Nama', 'BB (kg)', 'TB (cm)', 'THT', 'Vitamin C']], body: tableData, startY: 30 });
    doc.save('pemeriksaan-kesehatan.pdf');
    toast.success('PDF didownload');
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Pemeriksaan</h1>
        <div className="flex gap-2">
          <button onClick={exportPDF} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"><Download className="w-5 h-5" /></button>
          <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center"><Plus className="w-5 h-5 text-primary-foreground" /></button>
        </div>
      </div>

      {records.length === 0 ? (
        <EmptyState title="Belum ada data pemeriksaan" />
      ) : (
        records.map(r => (
          <div key={r.id} className="sanfiq-card">
            <div className="flex items-start gap-3">
              <Stethoscope className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">{r.santri?.nama || '-'}</p>
                <p className="text-xs text-muted-foreground">BB: {r.bb || '-'}kg · TB: {r.tb || '-'}cm · THT: {r.tht || '-'}</p>
                <p className="text-xs text-muted-foreground">Vitamin C: {r.vitamin_c ? '✅' : '❌'} · {r.tanggal}</p>
              </div>
            </div>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Input Pemeriksaan">
        <div className="space-y-4">
          <select className="sanfiq-input" value={santriId} onChange={e => setSantriId(e.target.value)}>
            <option value="">Pilih Santri</option>
            {santriList.map(s => <option key={s.id} value={s.id}>{s.nama}</option>)}
          </select>
          <input className="sanfiq-input" type="number" placeholder="Berat Badan (kg)" value={bb} onChange={e => setBb(e.target.value)} />
          <input className="sanfiq-input" type="number" placeholder="Tinggi Badan (cm)" value={tb} onChange={e => setTb(e.target.value)} />
          <input className="sanfiq-input" placeholder="THT" value={tht} onChange={e => setTht(e.target.value)} />
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={vitaminC} onChange={e => setVitaminC(e.target.checked)} className="w-5 h-5 rounded accent-primary" />
            <span className="text-sm font-semibold text-foreground">Vitamin C</span>
          </label>
          <button className="sanfiq-btn-primary" onClick={addRecord}>Simpan</button>
        </div>
      </Modal>
    </div>
  );
};

export default CheckupPage;
