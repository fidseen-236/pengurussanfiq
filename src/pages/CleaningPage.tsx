import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Sparkles, Download, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { createPDF, addTable, savePDF } from '@/utils/pdfHelper';

const CleaningPage: React.FC = () => {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [santriList, setSantriList] = useState<any[]>([]);
  const [santriId, setSantriId] = useState('');
  const [tempat, setTempat] = useState('');
  const [hari, setHari] = useState('');

  useEffect(() => { fetchSchedules(); fetchSantri(); }, []);

  const fetchSchedules = async () => {
    const { data } = await supabase.from('jadwal').select('*').ilike('kegiatan', '%piket%').order('hari');
    setSchedules(data || []);
    setLoading(false);
  };

  const fetchSantri = async () => {
    const { data } = await supabase.from('santri').select('id, nama');
    setSantriList(data || []);
  };

  const addSchedule = async () => {
    if (!santriId || !tempat || !hari) { toast.error('Isi semua field'); return; }
    const santri = santriList.find(s => s.id === santriId);
    const { error } = await supabase.from('jadwal').insert({ type: 'harian', hari, kegiatan: `Piket - ${santri?.nama}`, tempat });
    if (error) { toast.error(error.message); return; }
    toast.success('Jadwal piket ditambahkan');
    setShowAdd(false); setSantriId(''); setTempat(''); setHari(''); fetchSchedules();
  };

  const deleteSchedule = async (id: string) => {
    await supabase.from('jadwal').delete().eq('id', id);
    toast.success('Jadwal dihapus');
    fetchSchedules();
  };

  const exportPDF = () => {
    const doc = createPDF('JADWAL PIKET KEBERSIHAN', 'Pesantren AT-TAUFIQ');
    addTable(doc, [['Hari', 'Santri/Kegiatan', 'Tempat']], schedules.map(s => [s.hari || '-', s.kegiatan, s.tempat || '-']));
    savePDF(doc, 'jadwal-piket.pdf');
    toast.success('PDF didownload');
  };

  if (loading) return <SkeletonList />;

  const HARI_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-extrabold text-foreground">Jadwal Piket</h1>
        <div className="flex gap-2">
          <button onClick={exportPDF} className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center"><Download className="w-4 h-4" /></button>
          <button onClick={() => setShowAdd(true)} className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><Plus className="w-4 h-4 text-primary-foreground" /></button>
        </div>
      </div>

      {schedules.length === 0 ? <EmptyState title="Belum ada jadwal piket" /> : (
        schedules.map(s => (
          <div key={s.id} className="sanfiq-card flex items-center gap-3">
            <Sparkles className="w-4 h-4 text-primary" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">{s.kegiatan}</p>
              <p className="text-xs text-muted-foreground">{s.hari} · {s.tempat}</p>
            </div>
            <button onClick={() => deleteSchedule(s.id)} className="w-7 h-7 rounded-lg bg-destructive/10 flex items-center justify-center">
              <Trash2 className="w-3 h-3 text-destructive" />
            </button>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tambah Jadwal Piket">
        <div className="space-y-3">
          <select className="sanfiq-input" value={santriId} onChange={e => setSantriId(e.target.value)}>
            <option value="">Pilih Santri</option>
            {santriList.map(s => <option key={s.id} value={s.id}>{s.nama}</option>)}
          </select>
          <input className="sanfiq-input" placeholder="Tempat (cth: Masjid)" value={tempat} onChange={e => setTempat(e.target.value)} />
          <select className="sanfiq-input" value={hari} onChange={e => setHari(e.target.value)}>
            <option value="">Pilih Hari</option>
            {HARI_LIST.map(h => <option key={h} value={h}>{h}</option>)}
          </select>
          <button className="sanfiq-btn-primary" onClick={addSchedule}>Simpan</button>
        </div>
      </Modal>
    </div>
  );
};

export default CleaningPage;
