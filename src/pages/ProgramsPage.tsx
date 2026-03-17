import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { Program } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

const ProgramsPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [isi, setIsi] = useState('');

  useEffect(() => { fetchPrograms(); }, []);

  const fetchPrograms = async () => {
    const { data } = await supabase.from('program').select('*').order('created_at', { ascending: false });
    setPrograms((data || []) as Program[]);
    setLoading(false);
  };

  const addProgram = async () => {
    if (!isi) { toast.error('Isi program kerja'); return; }
    const { error } = await supabase.from('program').insert({ role: profile!.role, isi });
    if (error) { toast.error(error.message); return; }
    toast.success('Program kerja ditambahkan');
    setShowAdd(false); setIsi(''); fetchPrograms();
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Program Kerja</h1>
        <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
          <Plus className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>

      {programs.length === 0 ? (
        <EmptyState title="Belum ada program" description="Buat program kerja pertama" />
      ) : (
        programs.map(p => (
          <div key={p.id} className="sanfiq-card">
            <p className="text-sm font-semibold text-foreground">{p.isi}</p>
            <p className="text-xs text-muted-foreground mt-2">{p.role} · {format(new Date(p.created_at), 'dd MMM yyyy', { locale: localeId })}</p>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tambah Program Kerja">
        <div className="space-y-4">
          <textarea className="sanfiq-input min-h-[120px]" placeholder="Tulis program kerja..." value={isi} onChange={e => setIsi(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={addProgram}>Simpan</button>
        </div>
      </Modal>
    </div>
  );
};

export default ProgramsPage;
