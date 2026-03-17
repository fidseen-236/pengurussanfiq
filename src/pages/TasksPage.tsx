import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { Task, UserRole, ROLE_LABELS } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, CheckCircle, Clock, Play } from 'lucide-react';
import { toast } from 'sonner';

const ROLES: UserRole[] = ['KETUA_SANTRI','WAKIL_KETUA_SANTRI','SEKRETARIS','BENDAHARA','KEAMANAN','PENDIDIKAN','UBUDIYAH','TATA_BOGA','KESEHATAN','KEBERSIHAN'];

const TasksPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [isi, setIsi] = useState('');
  const [keRole, setKeRole] = useState<UserRole | ''>('');

  const isKetua = profile?.role === 'KETUA_SANTRI' || profile?.role === 'WAKIL_KETUA_SANTRI';

  useEffect(() => { fetchTasks(); }, [profile]);

  const fetchTasks = async () => {
    if (!profile) return;
    let query = supabase.from('tasks').select('*').order('created_at', { ascending: false });
    if (isKetua) {
      query = query.eq('dari_role', profile.role);
    } else {
      query = query.eq('ke_role', profile.role);
    }
    const { data } = await query;
    setTasks((data || []) as Task[]);
    setLoading(false);
  };

  const addTask = async () => {
    if (!isi || !keRole) { toast.error('Isi semua field'); return; }
    const { error } = await supabase.from('tasks').insert({ dari_role: profile!.role, ke_role: keRole, isi, status: 'TODO' });
    if (error) { toast.error(error.message); return; }
    // Notify
    await supabase.from('notifications').insert({ title: 'Tugas Baru', message: `Tugas dari ${ROLE_LABELS[profile!.role]}: ${isi}`, target_role: keRole });
    toast.success('Tugas berhasil ditambahkan');
    setShowAdd(false);
    setIsi('');
    setKeRole('');
    fetchTasks();
  };

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('tasks').update({ status }).eq('id', id);
    toast.success('Status diupdate');
    fetchTasks();
  };

  if (loading) return <SkeletonList />;

  const statusIcon = (s: string) => {
    if (s === 'DONE') return <CheckCircle className="w-4 h-4 text-primary" />;
    if (s === 'DOING') return <Play className="w-4 h-4 text-accent" />;
    return <Clock className="w-4 h-4 text-muted-foreground" />;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Tugas</h1>
        {isKetua && (
          <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Plus className="w-5 h-5 text-primary-foreground" />
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <EmptyState title="Belum ada tugas" description={isKetua ? 'Buat tugas pertama' : 'Belum ada tugas untuk Anda'} />
      ) : (
        tasks.map(t => (
          <div key={t.id} className="sanfiq-card">
            <div className="flex items-start gap-3">
              {statusIcon(t.status)}
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">{t.isi}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {isKetua ? `Ke: ${ROLE_LABELS[t.ke_role]}` : `Dari: ${ROLE_LABELS[t.dari_role]}`}
                </p>
              </div>
            </div>
            {!isKetua && t.status !== 'DONE' && (
              <div className="flex gap-2 mt-3">
                {t.status === 'TODO' && (
                  <button className="flex-1 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-bold" onClick={() => updateStatus(t.id, 'DOING')}>Mulai</button>
                )}
                <button className="flex-1 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold" onClick={() => updateStatus(t.id, 'DONE')}>Selesai</button>
              </div>
            )}
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Buat Tugas Baru">
        <div className="space-y-4">
          <div>
            <label className="sanfiq-label">Tujuan Role</label>
            <select className="sanfiq-input" value={keRole} onChange={e => setKeRole(e.target.value as UserRole)}>
              <option value="">Pilih role</option>
              {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
          </div>
          <div>
            <label className="sanfiq-label">Isi Tugas</label>
            <textarea className="sanfiq-input min-h-[100px]" placeholder="Tulis tugas..." value={isi} onChange={e => setIsi(e.target.value)} />
          </div>
          <button className="sanfiq-btn-primary" onClick={addTask}>Kirim Tugas</button>
        </div>
      </Modal>
    </div>
  );
};

export default TasksPage;
