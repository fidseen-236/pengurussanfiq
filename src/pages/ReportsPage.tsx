import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Keuangan } from '@/types';
import { SkeletonList } from '@/components/SkeletonCard';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const COLORS = ['hsl(142,76%,36%)', 'hsl(0,84%,60%)'];

const ReportsPage: React.FC = () => {
  const [records, setRecords] = useState<Keuangan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchRecords(); }, []);

  const fetchRecords = async () => {
    const { data } = await supabase.from('keuangan').select('*').order('tanggal', { ascending: false });
    setRecords((data || []) as Keuangan[]);
    setLoading(false);
  };

  const masuk = records.filter(r => r.type === 'masuk').reduce((a, b) => a + Number(b.nominal), 0);
  const keluar = records.filter(r => r.type === 'keluar').reduce((a, b) => a + Number(b.nominal), 0);
  const pieData = [{ name: 'Masuk', value: masuk }, { name: 'Keluar', value: keluar }];

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('LAPORAN KEUANGAN', 14, 20);
    doc.text('Pesantren AT-TAUFIQ', 14, 28);
    doc.setFontSize(10);
    
    const tableData = records.map(r => [
      r.tanggal, r.type === 'masuk' ? 'Masuk' : 'Keluar',
      `Rp${Number(r.nominal).toLocaleString('id-ID')}`, r.keterangan || '-'
    ]);
    
    (doc as any).autoTable({
      head: [['Tanggal', 'Tipe', 'Nominal', 'Keterangan']],
      body: tableData,
      startY: 35,
    });
    
    const finalY = (doc as any).lastAutoTable?.finalY || 35;
    doc.text(`Total Masuk: Rp${masuk.toLocaleString('id-ID')}`, 14, finalY + 10);
    doc.text(`Total Keluar: Rp${keluar.toLocaleString('id-ID')}`, 14, finalY + 18);
    doc.text(`Saldo: Rp${(masuk - keluar).toLocaleString('id-ID')}`, 14, finalY + 26);
    
    doc.save('laporan-keuangan.pdf');
    toast.success('PDF didownload');
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Laporan</h1>
        <button onClick={exportPDF} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
          <Download className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="sanfiq-card text-center">
          <p className="text-xs text-muted-foreground">Pemasukan</p>
          <p className="text-lg font-extrabold text-primary">Rp{masuk.toLocaleString('id-ID')}</p>
        </div>
        <div className="sanfiq-card text-center">
          <p className="text-xs text-muted-foreground">Pengeluaran</p>
          <p className="text-lg font-extrabold text-destructive">Rp{keluar.toLocaleString('id-ID')}</p>
        </div>
      </div>

      <div className="sanfiq-card text-center">
        <p className="text-xs text-muted-foreground mb-1">Saldo</p>
        <p className="text-2xl font-extrabold text-primary">Rp{(masuk - keluar).toLocaleString('id-ID')}</p>
      </div>

      {pieData.some(d => d.value > 0) && (
        <div className="sanfiq-card">
          <p className="sanfiq-label">Distribusi</p>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" label={({ name }) => name}>
                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
