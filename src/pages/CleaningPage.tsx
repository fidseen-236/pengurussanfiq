import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Sparkles, Download } from 'lucide-react';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface CleaningSchedule {
  id: string;
  santri_name: string;
  tempat: string;
  hari: string;
  created_at: string;
}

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
    // We'll use jadwal table with a 'kebersihan' convention via tempat field
    const { data } = await supabase.from('jadwal').select('*').eq('type', 'harian').ilike('kegiatan', '%piket%').order('hari');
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
    const { error } = await supabase.from('jadwal').insert({
      type: 'harian', hari, kegiatan: `Piket - ${santri?.nama}`, tempat, ustad: '',
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Jadwal piket ditambahkan');
    setShowAdd(false); setSantriId(''); setTempat(''); setHari(''); fetchSchedules();
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text('JADWAL PIKET KEBERSIHAN - Pesantren AT-TAUFIQ', 14, 20);
    const tableData = schedules.map(s => [s.hari || '-', s.kegiatan, s.tempat || '-']);
    (doc as any).autoTable({ head: [['Hari', 'Santri/Kegiatan', 'Tempat']], body: tableData, startY: 30 });
    doc.save('jadwal-piket.pdf');
    toast.success('PDF didownload');
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Jadwal Piket</h1>
        <div className="flex gap-2">
          <button onClick={exportPDF} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"><Download className="w-5 h-5" /></button>
          <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center"><Plus className="w-5 h-5 text-primary-foreground" /></button>
        </div>
      </div>

      {schedules.length === 0 ? (
        <EmptyState title="Belum ada jadwal piket" />
      ) : (
        schedules.map(s => (
          <div key={s.id} className="sanfiq-card flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-primary" />
            <div>
              <p className="text-sm font-semibold text-foreground">{s.kegiatan}</p>
              <p className="text-xs text-muted-foreground">{s.hari} · {s.tempat}</p>
            </div>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tambah Jadwal Piket">
        <div className="space-y-4">
          <select className="sanfiq-input" value={santriId} onChange={e => setSantriId(e.target.value)}>
            <option value="">Pilih Santri</option>
            {santriList.map(s => <option key={s.id} value={s.id}>{s.nama}</option>)}
          </select>
          <input className="sanfiq-input" placeholder="Tempat" value={tempat} onChange={e => setTempat(e.target.value)} />
          <input className="sanfiq-input" placeholder="Hari (cth: Senin)" value={hari} onChange={e => setHari(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={addSchedule}>Simpan</button>
        </div>
      </Modal>
    </div>
  );
};

export default CleaningPage;
