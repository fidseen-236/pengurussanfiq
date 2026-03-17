import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { UserRole, ROLE_LABELS } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, MessageSquare, Send } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

const ROLES: UserRole[] = [
  'KETUA_SANTRI','WAKIL_KETUA_SANTRI','SEKRETARIS','BENDAHARA',
  'KEAMANAN','PENDIDIKAN','UBUDIYAH','TATA_BOGA','KESEHATAN','KEBERSIHAN'
];

interface Saran {
  id: string;
  dari_user: string;
  dari_role: UserRole;
  ke_role?: UserRole;
  isi: string;
  created_at: string;
  profiles?: { nama: string };
}

const MessagesPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [messages, setMessages] = useState<Saran[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [isi, setIsi] = useState('');
  const [keRole, setKeRole] = useState<UserRole | 'SEMUA' | ''>('');
  const [filter, setFilter] = useState<'semua' | 'masuk' | 'keluar'>('semua');

  const isKetua = profile?.role === 'KETUA_SANTRI' || profile?.role === 'WAKIL_KETUA_SANTRI';

  useEffect(() => { fetchMessages(); }, [profile]);

  const fetchMessages = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('saran')
      .select('*, profiles:dari_user(nama)')
      .order('created_at', { ascending: false });
    setMessages((data || []) as Saran[]);
    setLoading(false);
  };

  const filteredMessages = messages.filter(m => {
    if (filter === 'keluar') return m.dari_user === profile?.id;
    if (filter === 'masuk') return m.ke_role === profile?.role || (!m.ke_role && m.dari_user !== profile?.id);
    return true;
  });

  const sendMessage = async () => {
    if (!isi) { toast.error('Tulis pesan terlebih dahulu'); return; }
    const targetRole = keRole === 'SEMUA' ? null : keRole || null;
    const { error } = await supabase.from('saran').insert({
      dari_user: profile!.id,
      dari_role: profile!.role,
      ke_role: targetRole,
      isi,
    });
    if (error) { toast.error(error.message); return; }

    // Send notification
    if (targetRole) {
      await supabase.from('notifications').insert({
        title: 'Pesan Baru',
        message: `Saran dari ${ROLE_LABELS[profile!.role]}: ${isi.substring(0, 50)}...`,
        target_role: targetRole,
      });
    } else {
      await supabase.from('notifications').insert({
        title: 'Pesan untuk Semua',
        message: `Saran dari ${ROLE_LABELS[profile!.role]}: ${isi.substring(0, 50)}...`,
      });
    }

    toast.success('Pesan terkirim');
    setShowAdd(false);
    setIsi('');
    setKeRole('');
    fetchMessages();
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Saran & Pesan</h1>
        <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
          <Plus className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4">
        {(['semua', 'masuk', 'keluar'] as const).map(f => (
          <button
            key={f}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${filter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filteredMessages.length === 0 ? (
        <EmptyState title="Belum ada pesan" description="Kirim pesan atau saran pertama" />
      ) : (
        filteredMessages.map(m => (
          <div key={m.id} className={`sanfiq-card ${m.dari_user === profile?.id ? 'border-l-4 border-l-primary' : ''}`}>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <MessageSquare className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold text-foreground">{m.profiles?.nama || 'Unknown'}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-semibold">{ROLE_LABELS[m.dari_role]}</span>
                </div>
                {m.ke_role && (
                  <p className="text-[10px] text-primary font-semibold mb-1">→ {ROLE_LABELS[m.ke_role]}</p>
                )}
                {!m.ke_role && (
                  <p className="text-[10px] text-secondary font-semibold mb-1">→ Semua</p>
                )}
                <p className="text-sm text-foreground">{m.isi}</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {format(new Date(m.created_at), 'dd MMM yyyy HH:mm', { locale: localeId })}
                </p>
              </div>
            </div>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Kirim Pesan / Saran">
        <div className="space-y-4">
          <div>
            <label className="sanfiq-label">Tujuan</label>
            <select className="sanfiq-input" value={keRole} onChange={e => setKeRole(e.target.value as any)}>
              <option value="">Pilih tujuan</option>
              <option value="SEMUA">Semua Role</option>
              {ROLES.filter(r => r !== profile?.role).map(r => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="sanfiq-label">Pesan / Saran</label>
            <textarea
              className="sanfiq-input min-h-[120px]"
              placeholder="Tulis pesan atau saran..."
              value={isi}
              onChange={e => setIsi(e.target.value)}
            />
          </div>
          <button className="sanfiq-btn-primary flex items-center justify-center gap-2" onClick={sendMessage}>
            <Send className="w-4 h-4" />
            Kirim
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default MessagesPage;
