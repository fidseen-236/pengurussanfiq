import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { Rating, UserRole, ROLE_LABELS } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Star } from 'lucide-react';
import { toast } from 'sonner';

const ROLES: UserRole[] = ['KETUA_SANTRI','WAKIL_KETUA_SANTRI','SEKRETARIS','BENDAHARA','KEAMANAN','PENDIDIKAN','UBUDIYAH','TATA_BOGA','KESEHATAN','KEBERSIHAN'];

const RatingsPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [keRole, setKeRole] = useState<UserRole | ''>('');
  const [bintang, setBintang] = useState(0);
  const [komentar, setKomentar] = useState('');

  useEffect(() => { fetchRatings(); }, []);

  const fetchRatings = async () => {
    const { data } = await supabase.from('rating').select('*').order('created_at', { ascending: false });
    setRatings((data || []) as Rating[]);
    setLoading(false);
  };

  const addRating = async () => {
    if (!keRole || !bintang) { toast.error('Pilih role dan bintang'); return; }
    const { error } = await supabase.from('rating').insert({ dari_role: profile!.role, ke_role: keRole, bintang, komentar });
    if (error) { toast.error(error.message); return; }
    await supabase.from('notifications').insert({ title: 'Rating Baru', message: `Rating ${bintang}⭐ dari ${ROLE_LABELS[profile!.role]}`, target_role: keRole });
    toast.success('Rating dikirim');
    setShowAdd(false); setKeRole(''); setBintang(0); setKomentar(''); fetchRatings();
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Rating</h1>
        <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
          <Plus className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>

      {ratings.length === 0 ? (
        <EmptyState title="Belum ada rating" />
      ) : (
        ratings.map(r => (
          <div key={r.id} className="sanfiq-card">
            <div className="flex items-center gap-1 mb-1">
              {[1,2,3,4,5].map(i => <Star key={i} className={`w-4 h-4 ${i <= r.bintang ? 'text-accent fill-accent' : 'text-muted'}`} />)}
            </div>
            <p className="text-sm text-foreground">{r.komentar || '-'}</p>
            <p className="text-xs text-muted-foreground mt-1">{ROLE_LABELS[r.dari_role]} → {ROLE_LABELS[r.ke_role]}</p>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Beri Rating">
        <div className="space-y-4">
          <div>
            <label className="sanfiq-label">Tujuan Role</label>
            <select className="sanfiq-input" value={keRole} onChange={e => setKeRole(e.target.value as UserRole)}>
              <option value="">Pilih role</option>
              {ROLES.filter(r => r !== profile?.role).map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
          </div>
          <div>
            <label className="sanfiq-label">Bintang</label>
            <div className="flex gap-2">
              {[1,2,3,4,5].map(i => (
                <button key={i} onClick={() => setBintang(i)}>
                  <Star className={`w-8 h-8 ${i <= bintang ? 'text-accent fill-accent' : 'text-muted'}`} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="sanfiq-label">Komentar</label>
            <textarea className="sanfiq-input min-h-[80px]" placeholder="Komentar..." value={komentar} onChange={e => setKomentar(e.target.value)} />
          </div>
          <button className="sanfiq-btn-primary" onClick={addRating}>Kirim Rating</button>
        </div>
      </Modal>
    </div>
  );
};

export default RatingsPage;
