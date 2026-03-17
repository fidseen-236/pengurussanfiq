import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Pelanggaran } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, AlertTriangle, Download, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { createPDF, addTable, savePDF } from '@/utils/pdfHelper';

const ViolationsPage: React.FC = () => {
  const [violations, setViolations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showDelete, setShowDelete] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [santriList, setSantriList] = useState<any[]>([]);
  const [santriId, setSantriId] = useState('');
  const [jenis, setJenis] = useState('');
  const [poin, setPoin] = useState('');
  const [tindakan, setTindakan] = useState('');

  useEffect(() => { fetchViolations(); fetchSantri(); }, []);

  const fetchViolations = async () => {
    const { data } = await supabase.from('pelanggaran').select('*, santri(nama, nis)').order('tanggal', { ascending: false });
    setViolations(data || []);
    setLoading(false);
  };

  const fetchSantri = async () => {
    const { data } = await supabase.from('santri').select('id, nama, nis');
    setSantriList(data || []);
  };

  const resetForm = () => { setSantriId(''); setJenis(''); setPoin(''); setTindakan(''); setEditing(null); };

  const saveViolation = async () => {
    if (!santriId || !jenis || !poin) { toast.error('Isi semua field'); return; }
    if (editing) {
      await supabase.from('pelanggaran').update({ santri_id: santriId, jenis, poin: Number(poin), tindakan }).eq('id', editing.id);
      toast.success('Pelanggaran diupdate');
    } else {
      await supabase.from('pelanggaran').insert({ santri_id: santriId, jenis, poin: Number(poin), tindakan });
      const santri = santriList.find(s => s.id === santriId);
      await supabase.from('notifications').insert({ title: 'Pelanggaran Baru', message: `${santri?.nama}: ${jenis} (${poin} poin)`, target_role: 'KETUA_SANTRI' });
      toast.success('Pelanggaran dicatat');
    }
    setShowAdd(false); resetForm(); fetchViolations();
  };

  const deleteViolation = async () => {
    if (!showDelete) return;
    await supabase.from('pelanggaran').delete().eq('id', showDelete.id);
    toast.success('Pelanggaran dihapus');
    setShowDelete(null); fetchViolations();
  };

  const openEdit = (v: any) => {
    setEditing(v);
    setSantriId(v.santri_id);
    setJenis(v.jenis);
    setPoin(String(v.poin));
    setTindakan(v.tindakan || '');
    setShowAdd(true);
  };

  const exportPDF = () => {
    const doc = createPDF('LAPORAN PELANGGARAN SANTRI', 'Pesantren AT-TAUFIQ');
    addTable(doc, [['Tanggal', 'Nama', 'NIS', 'Jenis', 'Poin', 'Tindakan']], violations.map(v => [v.tanggal, v.santri?.nama || '-', v.santri?.nis || '-', v.jenis, v.poin, v.tindakan || '-']));
    savePDF(doc, 'laporan-pelanggaran.pdf');
    toast.success('PDF didownload');
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-extrabold text-foreground">Pelanggaran</h1>
        <div className="flex gap-2">
          <button onClick={exportPDF} className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center"><Download className="w-4 h-4" /></button>
          <button onClick={() => { resetForm(); setShowAdd(true); }} className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><Plus className="w-4 h-4 text-primary-foreground" /></button>
        </div>
      </div>

      {violations.length === 0 ? <EmptyState title="Belum ada pelanggaran" /> : (
        violations.map(v => (
          <div key={v.id} className="sanfiq-card">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-accent mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">{v.santri?.nama || '-'}</p>
                <p className="text-xs text-muted-foreground">{v.jenis} · {v.poin} poin</p>
                {v.tindakan && <p className="text-xs text-primary mt-0.5">Tindakan: {v.tindakan}</p>}
                <p className="text-[10px] text-muted-foreground mt-0.5">{v.tanggal}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(v)} className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center"><Edit2 className="w-3 h-3" /></button>
                <button onClick={() => setShowDelete(v)} className="w-7 h-7 rounded-lg bg-destructive/10 flex items-center justify-center"><Trash2 className="w-3 h-3 text-destructive" /></button>
              </div>
            </div>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); resetForm(); }} title={editing ? 'Edit Pelanggaran' : 'Catat Pelanggaran'}>
        <div className="space-y-3">
          <select className="sanfiq-input" value={santriId} onChange={e => setSantriId(e.target.value)}>
            <option value="">Pilih Santri</option>
            {santriList.map(s => <option key={s.id} value={s.id}>{s.nama}</option>)}
          </select>
          <input className="sanfiq-input" placeholder="Jenis Pelanggaran" value={jenis} onChange={e => setJenis(e.target.value)} />
          <input className="sanfiq-input" type="number" placeholder="Poin" value={poin} onChange={e => setPoin(e.target.value)} />
          <input className="sanfiq-input" placeholder="Tindakan" value={tindakan} onChange={e => setTindakan(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={saveViolation}>{editing ? 'Update' : 'Simpan'}</button>
        </div>
      </Modal>

      <Modal open={!!showDelete} onClose={() => setShowDelete(null)} title="Hapus Pelanggaran?">
        <p className="text-sm text-muted-foreground mb-4">Yakin ingin menghapus data pelanggaran ini?</p>
        <div className="flex gap-2">
          <button className="flex-1 sanfiq-btn-secondary" onClick={() => setShowDelete(null)}>Batal</button>
          <button className="flex-1 py-3.5 rounded-2xl bg-destructive text-destructive-foreground font-bold text-sm" onClick={deleteViolation}>Hapus</button>
        </div>
      </Modal>
    </div>
  );
};

export default ViolationsPage;
