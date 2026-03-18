import React, { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { supabase } from '@/lib/supabase';
import { ROLE_LABELS } from '@/types';
import { SkeletonList } from '@/components/SkeletonCard';
import { sounds } from '@/utils/sounds';
import { 
  Users, Wallet, AlertTriangle, CheckSquare, TrendingUp, TrendingDown, 
  MessageSquare, Sparkles, ArrowRight, CreditCard, AlertCircle,
  BarChart3, Clock, Award
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, Area, AreaChart } from 'recharts';
import { useNavigate } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const { profile } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [tunggakan, setTunggakan] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchStats(); }, [profile]);

  const fetchStats = async () => {
    if (!profile) return;
    try {
      const [santriRes, keuanganRes, pelanggaranRes, tasksRes] = await Promise.all([
        supabase.from('santri').select('id, nama, nis', { count: 'exact' }),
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

      // Auto check tunggakan - santri yang belum bayar bulan ini
      const allSantri = santriRes.data || [];
      const now = new Date();
      const bulanIni = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const { data: paidThisMonth } = await supabase.from('pembayaran')
        .select('santri_id')
        .gte('tanggal', `${bulanIni}-01`)
        .eq('status', 'LUNAS');
      
      const paidIds = new Set((paidThisMonth || []).map((p: any) => p.santri_id));
      const belumBayar = allSantri.filter((s: any) => !paidIds.has(s.id));
      setTunggakan(belumBayar);

      setStats({ totalSantri: santriRes.count || 0, totalMasuk: masuk, totalKeluar: keluar, saldo: masuk - keluar, totalPelanggaran: pelanggaranRes.count || 0, tasksDone, tasksTotal, chartData });
    } catch {}
    setLoading(false);
  };

  if (loading) return <SkeletonList count={4} />;

  const role = profile?.role;
  const isBendahara = role === 'BENDAHARA';
  const isKetua = role === 'KETUA_SANTRI' || role === 'WAKIL_KETUA_SANTRI';

  const handleQuickAction = (path: string) => {
    sounds.tap();
    navigate(path);
  };

  return (
    <div className="stagger-children">
      {/* Welcome card */}
      <div className="gradient-hero text-primary-foreground mb-5 -mx-4 -mt-4 rounded-none rounded-b-[2rem] px-5 py-6 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary-foreground/5" />
        <div className="absolute -bottom-16 -left-8 w-44 h-44 rounded-full bg-primary-foreground/5" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-accent" />
            <p className="text-xs text-primary-foreground/60 font-medium">Assalamu'alaikum,</p>
          </div>
          <h1 className="text-xl font-black tracking-tight">{profile?.nama}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Award className="w-3.5 h-3.5 text-accent" />
            <p className="text-xs text-primary-foreground/60 font-medium">{ROLE_LABELS[profile!.role]}</p>
          </div>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="sanfiq-card group">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
              <Users className="w-4 h-4 text-primary" />
            </div>
          </div>
          <p className="text-2xl font-black text-foreground">{stats?.totalSantri || 0}</p>
          <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Total Santri</p>
        </div>
        <div className="sanfiq-card group">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-xl bg-secondary/10 flex items-center justify-center">
              <CheckSquare className="w-4 h-4 text-secondary" />
            </div>
          </div>
          <p className="text-2xl font-black text-foreground">{stats?.tasksDone}<span className="text-sm text-muted-foreground font-medium">/{stats?.tasksTotal}</span></p>
          <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Tugas Selesai</p>
        </div>
      </div>

      {(isBendahara || isKetua) && (
        <>
          {/* Finance cards */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="sanfiq-card">
              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center mb-2">
                <TrendingUp className="w-4 h-4 text-primary" />
              </div>
              <p className="text-sm font-black text-foreground">Rp{(stats?.totalMasuk || 0).toLocaleString('id-ID')}</p>
              <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Pemasukan</p>
            </div>
            <div className="sanfiq-card">
              <div className="w-8 h-8 rounded-xl bg-destructive/10 flex items-center justify-center mb-2">
                <TrendingDown className="w-4 h-4 text-destructive" />
              </div>
              <p className="text-sm font-black text-foreground">Rp{(stats?.totalKeluar || 0).toLocaleString('id-ID')}</p>
              <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Pengeluaran</p>
            </div>
          </div>

          {/* Saldo */}
          <div className="sanfiq-card-elevated mb-4 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-primary/5" />
            <div className="flex justify-between items-center relative z-10">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest flex items-center gap-1.5">
                  <Wallet className="w-3 h-3" /> Saldo
                </p>
                <p className="text-2xl font-black text-primary mt-1">Rp{(stats?.saldo || 0).toLocaleString('id-ID')}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-primary" />
              </div>
            </div>
          </div>

          {/* Chart */}
          {stats?.chartData?.length > 0 && (
            <div className="sanfiq-card mb-4">
              <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest mb-3 flex items-center gap-1.5">
                <BarChart3 className="w-3 h-3" /> Grafik Keuangan
              </p>
              <ResponsiveContainer width="100%" height={140}>
                <AreaChart data={stats.chartData}>
                  <defs>
                    <linearGradient id="colorMasuk" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(174,65%,36%)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(174,65%,36%)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'hsl(210,8%,46%)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: 'hsl(210,8%,46%)' }} width={35} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 16, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,.1)', fontSize: 11 }} />
                  <Area type="monotone" dataKey="masuk" stroke="hsl(174,65%,36%)" strokeWidth={2.5} fill="url(#colorMasuk)" />
                  <Line type="monotone" dataKey="keluar" stroke="hsl(0,76%,57%)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Tunggakan Alert */}
          {tunggakan.length > 0 && (
            <div className="sanfiq-card-elevated mb-4 border-l-4 border-accent">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-4 h-4 text-accent" />
                <p className="text-xs font-bold text-foreground">Tunggakan Bulan Ini</p>
                <span className="badge-warning ml-auto">{tunggakan.length} santri</span>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {tunggakan.slice(0, 5).map((s: any) => (
                  <div key={s.id} className="flex items-center gap-2 py-1">
                    <CreditCard className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-foreground font-medium">{s.nama}</span>
                    <span className="text-[10px] text-muted-foreground ml-auto">{s.nis}</span>
                  </div>
                ))}
                {tunggakan.length > 5 && (
                  <p className="text-[10px] text-muted-foreground text-center pt-1">+{tunggakan.length - 5} lainnya</p>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {isKetua && (
        <>
          <div className="sanfiq-card flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-accent/15 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-accent" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] text-muted-foreground font-medium">Pelanggaran</p>
              <p className="text-lg font-black text-foreground">{stats?.totalPelanggaran || 0} <span className="text-xs font-medium text-muted-foreground">kasus</span></p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3 mt-4">
            <button onClick={() => handleQuickAction('/tasks')} 
                    className="sanfiq-card flex items-center gap-3 transition-all active:scale-[0.97]">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
                <CheckSquare className="w-5 h-5 text-primary" />
              </div>
              <span className="text-xs font-bold text-foreground">Kirim Tugas</span>
            </button>
            <button onClick={() => handleQuickAction('/messages')} 
                    className="sanfiq-card flex items-center gap-3 transition-all active:scale-[0.97]">
              <div className="w-10 h-10 rounded-2xl bg-secondary/10 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-secondary" />
              </div>
              <span className="text-xs font-bold text-foreground">Kirim Saran</span>
            </button>
          </div>
        </>
      )}

      {/* Time */}
      <div className="mt-4 flex items-center justify-center gap-1.5 text-muted-foreground/40">
        <Clock className="w-3 h-3" />
        <p className="text-[10px] font-medium">{new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>
    </div>
  );
};

export default Dashboard;
