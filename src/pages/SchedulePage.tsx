import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Jadwal } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Calendar, Download } from 'lucide-react';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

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
    const { data } = await supabase.from('jadwal').select('*').order('jam');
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

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text('JADWAL KEGIATAN - Pesantren AT-TAUFIQ', 14, 20);
    const tableData = filtered.map(s => [s.type, s.hari || '-', s.jam || '-', s.kegiatan, s.tempat || '-', s.ustad || '-']);
    (doc as any).autoTable({ head: [['Tipe', 'Hari', 'Jam', 'Kegiatan', 'Tempat', 'Ustad']], body: tableData, startY: 30 });
    doc.save('jadwal.pdf');
    toast.success('PDF didownload');
  };

  const filtered = filter === 'semua' ? schedules : schedules.filter(s => s.type === filter);

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Jadwal</h1>
        <div className="flex gap-2">
          <button onClick={exportPDF} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"><Download className="w-5 h-5" /></button>
          <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center"><Plus className="w-5 h-5 text-primary-foreground" /></button>
        </div>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {(['semua', 'harian', 'mingguan', 'bulanan'] as const).map(f => (
          <button key={f} className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${filter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`} onClick={() => setFilter(f)}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Belum ada jadwal" />
      ) : (
        filtered.map(s => (
          <div key={s.id} className="sanfiq-card">
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">{s.kegiatan}</p>
                <p className="text-xs text-muted-foreground">{s.hari && `${s.hari} · `}{s.jam || '-'} · {s.tempat || '-'}</p>
                {s.ustad && <p className="text-xs text-primary mt-0.5">Ustad: {s.ustad}</p>}
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-bold mt-1 inline-block">{s.type}</span>
              </div>
            </div>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tambah Jadwal">
        <div className="space-y-4">
          <div className="flex gap-2">
            {(['harian', 'mingguan', 'bulanan'] as const).map(t => (
              <button key={t} className={`flex-1 py-2 rounded-xl text-xs font-bold ${type === t ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`} onClick={() => setType(t)}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <input className="sanfiq-input" placeholder="Hari" value={hari} onChange={e => setHari(e.target.value)} />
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
