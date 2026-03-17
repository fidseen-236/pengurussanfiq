import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Keuangan } from '@/types';
import { SkeletonList } from '@/components/SkeletonCard';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { createPDF, addTable, savePDF } from '@/utils/pdfHelper';

const COLORS = ['hsl(174,62%,38%)', 'hsl(0,72%,55%)'];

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
    const doc = createPDF('LAPORAN KEUANGAN', 'Pesantren AT-TAUFIQ');
    addTable(doc, [['Tanggal', 'Tipe', 'Nominal', 'Keterangan']],
      records.map(r => [r.tanggal, r.type === 'masuk' ? 'Masuk' : 'Keluar', `Rp${Number(r.nominal).toLocaleString('id-ID')}`, r.keterangan || '-']));
    const finalY = (doc as any).lastAutoTable?.finalY || 40;
    doc.text(`Total Masuk: Rp${masuk.toLocaleString('id-ID')}`, 14, finalY + 10);
    doc.text(`Total Keluar: Rp${keluar.toLocaleString('id-ID')}`, 14, finalY + 18);
    doc.text(`Saldo: Rp${(masuk - keluar).toLocaleString('id-ID')}`, 14, finalY + 26);
    savePDF(doc, 'laporan-keuangan.pdf');
    toast.success('PDF didownload');
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-extrabold text-foreground">Laporan</h1>
        <button onClick={exportPDF} className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
          <Download className="w-4 h-4 text-primary-foreground" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="sanfiq-card text-center">
          <p className="text-[10px] text-muted-foreground">Pemasukan</p>
          <p className="text-base font-extrabold text-primary">Rp{masuk.toLocaleString('id-ID')}</p>
        </div>
        <div className="sanfiq-card text-center">
          <p className="text-[10px] text-muted-foreground">Pengeluaran</p>
          <p className="text-base font-extrabold text-destructive">Rp{keluar.toLocaleString('id-ID')}</p>
        </div>
      </div>

      <div className="sanfiq-card text-center">
        <p className="text-[10px] text-muted-foreground mb-0.5">Saldo</p>
        <p className="text-xl font-extrabold text-primary">Rp{(masuk - keluar).toLocaleString('id-ID')}</p>
      </div>

      {pieData.some(d => d.value > 0) && (
        <div className="sanfiq-card">
          <p className="sanfiq-label">Distribusi</p>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={35} outerRadius={60} dataKey="value" label={({ name }) => name}>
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
