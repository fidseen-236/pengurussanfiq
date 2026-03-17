import React, { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { supabase } from '@/lib/supabase';
import { SkeletonList } from '@/components/SkeletonCard';
import { Users, Wallet, AlertTriangle, CheckSquare, TrendingUp, TrendingDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['hsl(142,76%,36%)', 'hsl(160,84%,39%)', 'hsl(142,76%,50%)', 'hsl(48,96%,53%)'];

const Dashboard: React.FC = () => {
  const { profile } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, [profile]);

  const fetchStats = async () => {
    if (!profile) return;
    try {
      const [santriRes, keuanganRes, pelanggaranRes, tasksRes] = await Promise.all([
        supabase.from('santri').select('id', { count: 'exact', head: true }),
        supabase.from('keuangan').select('*'),
        supabase.from('pelanggaran').select('id', { count: 'exact', head: true }),
        supabase.from('tasks').select('*').eq('ke_role', profile.role),
      ]);

      const keuanganData = keuanganRes.data || [];
      const masuk = keuanganData.filter(k => k.type === 'masuk').reduce((a: number, b: any) => a + Number(b.nominal), 0);
      const keluar = keuanganData.filter(k => k.type === 'keluar').reduce((a: number, b: any) => a + Number(b.nominal), 0);
      
      // Group by date for chart
      const chartMap: Record<string, { masuk: number; keluar: number }> = {};
      keuanganData.forEach((k: any) => {
        const d = k.tanggal || 'unknown';
        if (!chartMap[d]) chartMap[d] = { masuk: 0, keluar: 0 };
        chartMap[d][k.type as 'masuk' | 'keluar'] += Number(k.nominal);
      });
      const chartData = Object.entries(chartMap).map(([date, val]) => ({ date: date.slice(5), ...val })).slice(-7);

      const tasksDone = (tasksRes.data || []).filter((t: any) => t.status === 'DONE').length;
      const tasksTotal = (tasksRes.data || []).length;

      setStats({
        totalSantri: santriRes.count || 0,
        totalMasuk: masuk,
        totalKeluar: keluar,
        saldo: masuk - keluar,
        totalPelanggaran: pelanggaranRes.count || 0,
        tasksDone,
        tasksTotal,
        chartData,
      });
    } catch {}
    setLoading(false);
  };

  if (loading) return <SkeletonList count={4} />;

  const role = profile?.role;
  const isBendahara = role === 'BENDAHARA';
  const isKetua = role === 'KETUA_SANTRI' || role === 'WAKIL_KETUA_SANTRI';

  return (
    <div>
      <h1 className="text-xl font-extrabold text-foreground mb-4">Dashboard</h1>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="sanfiq-card">
          <Users className="w-5 h-5 text-primary mb-2" />
          <p className="text-2xl font-extrabold text-foreground">{stats?.totalSantri || 0}</p>
          <p className="text-xs text-muted-foreground">Total Santri</p>
        </div>
        <div className="sanfiq-card">
          <CheckSquare className="w-5 h-5 text-secondary mb-2" />
          <p className="text-2xl font-extrabold text-foreground">{stats?.tasksDone}/{stats?.tasksTotal}</p>
          <p className="text-xs text-muted-foreground">Tugas Selesai</p>
        </div>
        {(isBendahara || isKetua) && (
          <>
            <div className="sanfiq-card">
              <TrendingUp className="w-5 h-5 text-primary mb-2" />
              <p className="text-lg font-extrabold text-foreground">Rp{(stats?.totalMasuk || 0).toLocaleString('id-ID')}</p>
              <p className="text-xs text-muted-foreground">Pemasukan</p>
            </div>
            <div className="sanfiq-card">
              <TrendingDown className="w-5 h-5 text-destructive mb-2" />
              <p className="text-lg font-extrabold text-foreground">Rp{(stats?.totalKeluar || 0).toLocaleString('id-ID')}</p>
              <p className="text-xs text-muted-foreground">Pengeluaran</p>
            </div>
          </>
        )}
      </div>

      {(isBendahara || isKetua) && (
        <div className="sanfiq-card">
          <p className="sanfiq-label">Saldo</p>
          <p className="text-2xl font-extrabold text-primary">Rp{(stats?.saldo || 0).toLocaleString('id-ID')}</p>
        </div>
      )}

      {(isBendahara || isKetua) && stats?.chartData?.length > 0 && (
        <div className="sanfiq-card">
          <p className="sanfiq-label">Grafik Keuangan</p>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={stats.chartData}>
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="masuk" stroke="hsl(142,76%,36%)" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="keluar" stroke="hsl(0,84%,60%)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {isKetua && (
        <div className="sanfiq-card">
          <p className="sanfiq-label">Pelanggaran</p>
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-accent" />
            <p className="text-lg font-bold text-foreground">{stats?.totalPelanggaran || 0} kasus</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
