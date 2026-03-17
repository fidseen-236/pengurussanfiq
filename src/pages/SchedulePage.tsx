import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Jadwal } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Calendar, Download, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { createPDF, addTable, savePDF } from '@/utils/pdfHelper';

const HARI_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

const SchedulePage: React.FC = () => {
  const [schedules, setSchedules] = useState<Jadwal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [type, setType] = useState<'harian' | 'mingguan' | 'bulanan'>('harian');
  const [hari, setHari] = useState('');
  const [jam, setJam] = useState('');
  const [kegiatan, setKegiatan] = useState('');
  const [tempat, setTempat] = useState('');
  const [ustad, setUstad] = useState('');
  const [filter, setFilter] = useState<'harian' | 'mingguan' | 'bulanan' | 'semua'>('semua');

  useEffect(() => { fetchSchedules(); }, []);

  const fetchSchedules = async () => {
    const { data } = await supabase.from('jadwal').select('*').not('kegiatan', 'ilike', '%piket%').order('jam');
    setSchedules((data || []) as Jadwal[]);
    setLoading(false);
  };

  const addSchedule = async () => {
    if (!kegiatan) { toast.error('Isi kegiatan'); return; }
    const { error } = await supabase.from('jadwal').insert({ type, hari, jam, kegiatan, tempat, ustad });
    if (error) { toast.error(error.message); return; }
    toast.success('Jadwal ditambahkan');
    setShowAdd(false); setHari(''); setJam(''); setKegiatan(''); setTempat(''); setUstad(''); fetchSchedules();
  };

  const deleteSchedule = async (id: string) => {
    await supabase.from('jadwal').delete().eq('id', id);
    toast.success('Jadwal dihapus');
    fetchSchedules();
  };

  const exportPDF = () => {
    const doc = createPDF('JADWAL KEGIATAN', 'Pesantren AT-TAUFIQ');
    addTable(doc, [['Tipe', 'Hari', 'Jam', 'Kegiatan', 'Tempat', 'Ustad']], filtered.map(s => [s.type, s.hari || '-', s.jam || '-', s.kegiatan, s.tempat || '-', s.ustad || '-']));
    savePDF(doc, 'jadwal-kegiatan.pdf');
    toast.success('PDF didownload');
  };

  const filtered = filter === 'semua' ? schedules : schedules.filter(s => s.type === filter);

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-extrabold text-foreground">Jadwal</h1>
        <div className="flex gap-2">
          <button onClick={exportPDF} className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center"><Download className="w-4 h-4" /></button>
          <button onClick={() => setShowAdd(true)} className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><Plus className="w-4 h-4 text-primary-foreground" /></button>
        </div>
      </div>

      <div className="flex gap-1.5 mb-3 overflow-x-auto pb-1">
        {(['semua', 'harian', 'mingguan', 'bulanan'] as const).map(f => (
          <button key={f} className={`px-3 py-1.5 rounded-lg text-[10px] font-bold whitespace-nowrap ${filter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`} onClick={() => setFilter(f)}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? <EmptyState title="Belum ada jadwal" /> : (
        filtered.map(s => (
          <div key={s.id} className="sanfiq-card flex items-start gap-3">
            <Calendar className="w-4 h-4 text-primary mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">{s.kegiatan}</p>
              <p className="text-xs text-muted-foreground">{s.hari && `${s.hari} · `}{s.jam || '-'} · {s.tempat || '-'}</p>
              {s.ustad && <p className="text-xs text-primary mt-0.5">Ustad: {s.ustad}</p>}
              <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-bold mt-1 inline-block">{s.type}</span>
            </div>
            <button onClick={() => deleteSchedule(s.id)} className="w-7 h-7 rounded-lg bg-destructive/10 flex items-center justify-center">
              <Trash2 className="w-3 h-3 text-destructive" />
            </button>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tambah Jadwal">
        <div className="space-y-3">
          <div className="flex gap-2">
            {(['harian', 'mingguan', 'bulanan'] as const).map(t => (
              <button key={t} className={`flex-1 py-2 rounded-xl text-xs font-bold ${type === t ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`} onClick={() => setType(t)}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <select className="sanfiq-input" value={hari} onChange={e => setHari(e.target.value)}>
            <option value="">Pilih Hari</option>
            {HARI_LIST.map(h => <option key={h} value={h}>{h}</option>)}
          </select>
          <input className="sanfiq-input" placeholder="Jam (cth: 05:00)" value={jam} onChange={e => setJam(e.target.value)} />
          <input className="sanfiq-input" placeholder="Kegiatan" value={kegiatan} onChange={e => setKegiatan(e.target.value)} />
          <input className="sanfiq-input" placeholder="Tempat" value={tempat} onChange={e => setTempat(e.target.value)} />
          <input className="sanfiq-input" placeholder="Ustad" value={ustad} onChange={e => setUstad(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={addSchedule}>Simpan</button>
        </div>
      </Modal>
    </div>
  );
};

export default SchedulePage;
