import React, { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { supabase } from '@/lib/supabase';
import { ROLE_LABELS } from '@/types';
import { SkeletonList } from '@/components/SkeletonCard';
import { Users, Wallet, AlertTriangle, CheckSquare, TrendingUp, TrendingDown, MessageSquare } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { useNavigate } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const { profile } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchStats(); }, [profile]);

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
      
      const chartMap: Record<string, { masuk: number; keluar: number }> = {};
      keuanganData.forEach((k: any) => {
        const d = k.tanggal || 'unknown';
        if (!chartMap[d]) chartMap[d] = { masuk: 0, keluar: 0 };
        chartMap[d][k.type as 'masuk' | 'keluar'] += Number(k.nominal);
      });
      const chartData = Object.entries(chartMap).map(([date, val]) => ({ date: date.slice(5), ...val })).slice(-7);

      const tasksDone = (tasksRes.data || []).filter((t: any) => t.status === 'DONE').length;
      const tasksTotal = (tasksRes.data || []).length;

      setStats({ totalSantri: santriRes.count || 0, totalMasuk: masuk, totalKeluar: keluar, saldo: masuk - keluar, totalPelanggaran: pelanggaranRes.count || 0, tasksDone, tasksTotal, chartData });
    } catch {}
    setLoading(false);
  };

  if (loading) return <SkeletonList count={4} />;

  const role = profile?.role;
  const isBendahara = role === 'BENDAHARA';
  const isKetua = role === 'KETUA_SANTRI' || role === 'WAKIL_KETUA_SANTRI';

  return (
    <div>
      {/* Welcome card */}
      <div className="sanfiq-card-elevated gradient-hero text-primary-foreground mb-4 -mx-4 -mt-3 rounded-none rounded-b-3xl px-5 py-5">
        <p className="text-xs text-primary-foreground/70">Assalamu'alaikum,</p>
        <h1 className="text-lg font-bold">{profile?.nama}</h1>
        <p className="text-xs text-primary-foreground/70 mt-0.5">{ROLE_LABELS[profile!.role]}</p>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="sanfiq-card">
          <Users className="w-4 h-4 text-primary mb-1" />
          <p className="text-xl font-extrabold text-foreground">{stats?.totalSantri || 0}</p>
          <p className="text-[10px] text-muted-foreground">Total Santri</p>
        </div>
        <div className="sanfiq-card">
          <CheckSquare className="w-4 h-4 text-secondary mb-1" />
          <p className="text-xl font-extrabold text-foreground">{stats?.tasksDone}/{stats?.tasksTotal}</p>
          <p className="text-[10px] text-muted-foreground">Tugas Selesai</p>
        </div>
      </div>

      {(isBendahara || isKetua) && (
        <>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="sanfiq-card">
              <TrendingUp className="w-4 h-4 text-primary mb-1" />
              <p className="text-sm font-extrabold text-foreground">Rp{(stats?.totalMasuk || 0).toLocaleString('id-ID')}</p>
              <p className="text-[10px] text-muted-foreground">Pemasukan</p>
            </div>
            <div className="sanfiq-card">
              <TrendingDown className="w-4 h-4 text-destructive mb-1" />
              <p className="text-sm font-extrabold text-foreground">Rp{(stats?.totalKeluar || 0).toLocaleString('id-ID')}</p>
              <p className="text-[10px] text-muted-foreground">Pengeluaran</p>
            </div>
          </div>

          <div className="sanfiq-card mb-3">
            <div className="flex justify-between items-center">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider">Saldo</p>
              <Wallet className="w-4 h-4 text-primary" />
            </div>
            <p className="text-xl font-extrabold text-primary mt-1">Rp{(stats?.saldo || 0).toLocaleString('id-ID')}</p>
          </div>

          {stats?.chartData?.length > 0 && (
            <div className="sanfiq-card">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider mb-2">Grafik Keuangan</p>
              <ResponsiveContainer width="100%" height={150}>
                <LineChart data={stats.chartData}>
                  <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 9 }} width={40} />
                  <Tooltip />
                  <Line type="monotone" dataKey="masuk" stroke="hsl(174,62%,38%)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="keluar" stroke="hsl(0,72%,55%)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}

      {isKetua && (
        <div className="sanfiq-card flex items-center gap-3">
          <AlertTriangle className="w-4 h-4 text-accent" />
          <div className="flex-1">
            <p className="text-[10px] text-muted-foreground">Pelanggaran</p>
            <p className="text-sm font-bold text-foreground">{stats?.totalPelanggaran || 0} kasus</p>
          </div>
        </div>
      )}

      {/* Quick actions for ketua */}
      {isKetua && (
        <div className="grid grid-cols-2 gap-3 mt-3">
          <button onClick={() => navigate('/tasks')} className="sanfiq-card flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-foreground">Kirim Tugas</span>
          </button>
          <button onClick={() => navigate('/messages')} className="sanfiq-card flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-foreground">Kirim Saran</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
