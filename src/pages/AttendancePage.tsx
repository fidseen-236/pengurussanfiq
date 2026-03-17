import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Absensi } from '@/types';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Download, Check, X, Clock, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const STATUS_OPTS = ['hadir', 'izin', 'sakit', 'alfa'] as const;

const AttendancePage: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [santriList, setSantriList] = useState<any[]>([]);
  const [showBulk, setShowBulk] = useState(false);
  const [bulkData, setBulkData] = useState<Record<string, string>>({});

  useEffect(() => { fetchRecords(); fetchSantri(); }, []);

  const fetchRecords = async () => {
    const { data } = await supabase.from('absensi').select('*, santri(nama, nis)').order('tanggal', { ascending: false }).limit(100);
    setRecords(data || []);
    setLoading(false);
  };

  const fetchSantri = async () => {
    const { data } = await supabase.from('santri').select('id, nama, nis');
    setSantriList(data || []);
  };

  const saveBulk = async () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const inserts = Object.entries(bulkData).map(([santri_id, status]) => ({ santri_id, tanggal: today, status }));
    if (inserts.length === 0) { toast.error('Pilih status absensi'); return; }
    const { error } = await supabase.from('absensi').insert(inserts);
    if (error) { toast.error(error.message); return; }
    toast.success('Absensi disimpan');
    setShowBulk(false); setBulkData({}); fetchRecords();
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text('LAPORAN ABSENSI - Pesantren AT-TAUFIQ', 14, 20);
    const tableData = records.map(r => [r.tanggal, r.santri?.nama || '-', r.santri?.nis || '-', r.status]);
    (doc as any).autoTable({ head: [['Tanggal', 'Nama', 'NIS', 'Status']], body: tableData, startY: 30 });
    doc.save('absensi.pdf');
    toast.success('PDF didownload');
  };

  const statusIcon = (s: string) => {
    if (s === 'hadir') return <Check className="w-4 h-4 text-primary" />;
    if (s === 'izin') return <Clock className="w-4 h-4 text-accent" />;
    if (s === 'sakit') return <AlertTriangle className="w-4 h-4 text-accent" />;
    return <X className="w-4 h-4 text-destructive" />;
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Absensi</h1>
        <div className="flex gap-2">
          <button onClick={exportPDF} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"><Download className="w-5 h-5" /></button>
          <button onClick={() => setShowBulk(!showBulk)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center"><Plus className="w-5 h-5 text-primary-foreground" /></button>
        </div>
      </div>

      {showBulk && (
        <div className="sanfiq-card-elevated mb-4">
          <p className="sanfiq-label mb-3">Absensi Hari Ini ({format(new Date(), 'dd/MM/yyyy')})</p>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {santriList.map(s => (
              <div key={s.id} className="flex items-center gap-2">
                <span className="text-xs font-semibold flex-1 truncate">{s.nama}</span>
                <div className="flex gap-1">
                  {STATUS_OPTS.map(st => (
                    <button key={st} className={`px-2 py-1 rounded-lg text-[10px] font-bold ${bulkData[s.id] === st ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                      onClick={() => setBulkData({ ...bulkData, [s.id]: st })}>
                      {st.charAt(0).toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button className="sanfiq-btn-primary mt-3" onClick={saveBulk}>Simpan Absensi</button>
        </div>
      )}

      {records.length === 0 ? (
        <EmptyState title="Belum ada data absensi" />
      ) : (
        records.map(r => (
          <div key={r.id} className="sanfiq-card flex items-center gap-3">
            {statusIcon(r.status)}
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">{r.santri?.nama || '-'}</p>
              <p className="text-xs text-muted-foreground">{r.tanggal}</p>
            </div>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              r.status === 'hadir' ? 'bg-primary/10 text-primary' :
              r.status === 'alfa' ? 'bg-destructive/10 text-destructive' : 'bg-accent/20 text-accent-foreground'
            }`}>{r.status}</span>
          </div>
        ))
      )}
    </div>
  );
};

export default AttendancePage;
