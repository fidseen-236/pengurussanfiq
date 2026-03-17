import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { Pembayaran, Keuangan } from '@/types';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Download, Camera } from 'lucide-react';
import { toast } from 'sonner';
import html2canvas from 'html2canvas';

const PaymentsPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [payments, setPayments] = useState<Pembayaran[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [santriId, setSantriId] = useState('');
  const [nominal, setNominal] = useState('');
  const [santriList, setSantriList] = useState<any[]>([]);
  const [showReceipt, setShowReceipt] = useState<Pembayaran | null>(null);

  useEffect(() => {
    fetchPayments();
    fetchSantri();
  }, []);

  const fetchPayments = async () => {
    const { data } = await supabase.from('pembayaran').select('*, santri(nama, nis)').order('tanggal', { ascending: false });
    setPayments((data || []) as any[]);
    setLoading(false);
  };

  const fetchSantri = async () => {
    const { data } = await supabase.from('santri').select('id, nama, nis');
    setSantriList(data || []);
  };

  const addPayment = async () => {
    if (!santriId || !nominal) { toast.error('Isi semua field'); return; }
    const { error } = await supabase.from('pembayaran').insert({
      santri_id: santriId, nominal: Number(nominal), status: 'LUNAS'
    });
    if (error) { toast.error(error.message); return; }
    // Also record in keuangan
    const santri = santriList.find(s => s.id === santriId);
    await supabase.from('keuangan').insert({
      type: 'masuk', nominal: Number(nominal),
      keterangan: `Pembayaran SPP - ${santri?.nama || ''}`,
      created_by: profile?.id,
    });
    await supabase.from('notifications').insert({
      title: 'Pembayaran Masuk', message: `Pembayaran Rp${Number(nominal).toLocaleString('id-ID')} dari ${santri?.nama}`,
      target_role: 'BENDAHARA',
    });
    toast.success('Pembayaran dicatat');
    setShowAdd(false); setSantriId(''); setNominal(''); fetchPayments();
  };

  const downloadReceipt = async () => {
    const el = document.getElementById('receipt-content');
    if (!el) return;
    const canvas = await html2canvas(el);
    const link = document.createElement('a');
    link.download = `kuitansi-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
    toast.success('Kuitansi didownload');
  };

  if (loading) return <SkeletonList />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Pembayaran</h1>
        <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
          <Plus className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>

      {payments.length === 0 ? (
        <EmptyState title="Belum ada pembayaran" />
      ) : (
        payments.map(p => (
          <div key={p.id} className="sanfiq-card" onClick={() => setShowReceipt(p)}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">{(p as any).santri?.nama || '-'}</p>
                <p className="text-xs text-muted-foreground">NIS: {(p as any).santri?.nis || '-'}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-primary">Rp{Number(p.nominal).toLocaleString('id-ID')}</p>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${p.status === 'LUNAS' ? 'bg-primary/10 text-primary' : 'bg-accent/20 text-accent-foreground'}`}>{p.status}</span>
              </div>
            </div>
          </div>
        ))
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Catat Pembayaran">
        <div className="space-y-4">
          <select className="sanfiq-input" value={santriId} onChange={e => setSantriId(e.target.value)}>
            <option value="">Pilih Santri</option>
            {santriList.map(s => <option key={s.id} value={s.id}>{s.nama} ({s.nis})</option>)}
          </select>
          <input className="sanfiq-input" type="number" placeholder="Nominal" value={nominal} onChange={e => setNominal(e.target.value)} />
          <button className="sanfiq-btn-primary" onClick={addPayment}>Simpan</button>
        </div>
      </Modal>

      <Modal open={!!showReceipt} onClose={() => setShowReceipt(null)} title="Kuitansi">
        {showReceipt && (
          <>
            <div id="receipt-content" className="bg-card p-5 rounded-2xl border border-border">
              <div className="text-center mb-4">
                <h3 className="font-extrabold text-foreground">PESANTREN AT-TAUFIQ</h3>
                <p className="text-xs text-muted-foreground">Kuitansi Pembayaran</p>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Nama:</span><span className="font-semibold">{(showReceipt as any).santri?.nama}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">NIS:</span><span>{(showReceipt as any).santri?.nis}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Nominal:</span><span className="font-bold text-primary">Rp{Number(showReceipt.nominal).toLocaleString('id-ID')}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Tanggal:</span><span>{showReceipt.tanggal}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Status:</span><span className="font-bold text-primary">{showReceipt.status}</span></div>
              </div>
            </div>
            <button className="sanfiq-btn-primary mt-4" onClick={downloadReceipt}>
              <Camera className="w-4 h-4 inline mr-2" />Download PNG
            </button>
          </>
        )}
      </Modal>
    </div>
  );
};

export default PaymentsPage;
