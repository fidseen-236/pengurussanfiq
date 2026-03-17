import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Santri, ParentData } from '@/types';
import { generateNIS } from '@/utils/generateNIS';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonCard';
import { Plus, Search, Edit2, Trash2, Download, Upload, ChevronRight, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

const EMPTY_PARENT: ParentData = { nama: '', ttl: '', alamat: '', no_hp: '', pendidikan: '', pekerjaan: '', penghasilan: '' };

const SantriPage: React.FC = () => {
  const [santriList, setSantriList] = useState<Santri[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState<Santri | null>(null);
  const [editing, setEditing] = useState<Santri | null>(null);
  
  // Form state
  const [form, setForm] = useState({
    nik: '', nama: '', ttl: '', alamat: '', asal_sekolah: '', hobi: '',
    ayah: { ...EMPTY_PARENT }, ibu: { ...EMPTY_PARENT }, wali: { ...EMPTY_PARENT },
  });

  useEffect(() => { fetchSantri(); }, []);

  const fetchSantri = async () => {
    const { data } = await supabase.from('santri').select('*').order('nama');
    setSantriList((data || []) as Santri[]);
    setLoading(false);
  };

  const resetForm = () => {
    setForm({ nik: '', nama: '', ttl: '', alamat: '', asal_sekolah: '', hobi: '', ayah: { ...EMPTY_PARENT }, ibu: { ...EMPTY_PARENT }, wali: { ...EMPTY_PARENT } });
    setEditing(null);
  };

  const saveSantri = async () => {
    if (!form.nik || !form.nama) { toast.error('NIK dan Nama wajib diisi'); return; }
    
    if (editing) {
      const { error } = await supabase.from('santri').update({
        nik: form.nik, nama: form.nama, ttl: form.ttl, alamat: form.alamat,
        asal_sekolah: form.asal_sekolah, hobi: form.hobi,
        ayah: form.ayah, ibu: form.ibu, wali: form.wali,
      }).eq('id', editing.id);
      if (error) { toast.error(error.message); return; }
      toast.success('Data santri diupdate');
    } else {
      const nis = generateNIS(santriList.length);
      const { error } = await supabase.from('santri').insert({
        nik: form.nik, nis, nama: form.nama, ttl: form.ttl, alamat: form.alamat,
        asal_sekolah: form.asal_sekolah, hobi: form.hobi,
        ayah: form.ayah, ibu: form.ibu, wali: form.wali,
      });
      if (error) { toast.error(error.message); return; }
      toast.success(`Santri ditambahkan. NIS: ${nis}`);
    }
    setShowForm(false); resetForm(); fetchSantri();
  };

  const deleteSantri = async (id: string) => {
    const { error } = await supabase.from('santri').delete().eq('id', id);
    if (error) { toast.error(error.message); return; }
    toast.success('Santri dihapus');
    setShowDetail(null);
    fetchSantri();
  };

  const exportExcel = () => {
    const data = santriList.map(s => ({
      NIK: s.nik, NIS: s.nis, Nama: s.nama, TTL: s.ttl, Alamat: s.alamat,
      'Asal Sekolah': s.asal_sekolah, Hobi: s.hobi,
      'Nama Ayah': s.ayah?.nama, 'HP Ayah': s.ayah?.no_hp,
      'Nama Ibu': s.ibu?.nama, 'HP Ibu': s.ibu?.no_hp,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Santri');
    XLSX.writeFile(wb, 'data-santri.xlsx');
    toast.success('Export berhasil');
  };

  const importExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows: any[] = XLSX.utils.sheet_to_json(ws);
    
    let count = santriList.length;
    for (const row of rows) {
      const nis = generateNIS(count);
      await supabase.from('santri').insert({
        nik: String(row.NIK || ''), nis, nama: row.Nama || '',
        ttl: row.TTL || '', alamat: row.Alamat || '',
        asal_sekolah: row['Asal Sekolah'] || '', hobi: row.Hobi || '',
        ayah: { nama: row['Nama Ayah'] || '', no_hp: row['HP Ayah'] || '' },
        ibu: { nama: row['Nama Ibu'] || '', no_hp: row['HP Ibu'] || '' },
      });
      count++;
    }
    toast.success(`${rows.length} santri diimport`);
    fetchSantri();
  };

  const isComplete = (s: Santri) => !!(s.nik && s.nis && s.nama && s.ttl && s.alamat && s.ayah?.nama && s.ibu?.nama);
  const filtered = santriList.filter(s => s.nama.toLowerCase().includes(search.toLowerCase()) || s.nis.includes(search) || s.nik.includes(search));

  const openEdit = (s: Santri) => {
    setEditing(s);
    setForm({
      nik: s.nik, nama: s.nama, ttl: s.ttl || '', alamat: s.alamat || '',
      asal_sekolah: s.asal_sekolah || '', hobi: s.hobi || '',
      ayah: s.ayah || { ...EMPTY_PARENT }, ibu: s.ibu || { ...EMPTY_PARENT }, wali: s.wali || { ...EMPTY_PARENT },
    });
    setShowForm(true);
  };

  if (loading) return <SkeletonList />;

  const ParentFields = ({ label, parent, onChange }: { label: string; parent: ParentData; onChange: (p: ParentData) => void }) => (
    <div className="space-y-2">
      <p className="sanfiq-label">{label}</p>
      <input className="sanfiq-input" placeholder="Nama" value={parent.nama || ''} onChange={e => onChange({ ...parent, nama: e.target.value })} />
      <input className="sanfiq-input" placeholder="TTL" value={parent.ttl || ''} onChange={e => onChange({ ...parent, ttl: e.target.value })} />
      <input className="sanfiq-input" placeholder="Alamat" value={parent.alamat || ''} onChange={e => onChange({ ...parent, alamat: e.target.value })} />
      <input className="sanfiq-input" placeholder="No HP" type="tel" value={parent.no_hp || ''} onChange={e => onChange({ ...parent, no_hp: e.target.value })} />
      <input className="sanfiq-input" placeholder="Pendidikan" value={parent.pendidikan || ''} onChange={e => onChange({ ...parent, pendidikan: e.target.value })} />
      <input className="sanfiq-input" placeholder="Pekerjaan" value={parent.pekerjaan || ''} onChange={e => onChange({ ...parent, pekerjaan: e.target.value })} />
      <input className="sanfiq-input" placeholder="Penghasilan" value={parent.penghasilan || ''} onChange={e => onChange({ ...parent, penghasilan: e.target.value })} />
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-foreground">Data Santri</h1>
        <div className="flex gap-2">
          <button onClick={exportExcel} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"><Download className="w-5 h-5" /></button>
          <label className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center cursor-pointer">
            <Upload className="w-5 h-5" />
            <input type="file" accept=".xlsx,.xls" className="hidden" onChange={importExcel} />
          </label>
          <button onClick={() => { resetForm(); setShowForm(true); }} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Plus className="w-5 h-5 text-primary-foreground" />
          </button>
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input className="sanfiq-input pl-10" placeholder="Cari santri..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Belum ada santri" description="Tambah santri pertama" />
      ) : (
        filtered.map(s => (
          <div key={s.id} className="sanfiq-card flex items-center gap-3" onClick={() => setShowDetail(s)}>
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-primary font-bold text-sm">{s.nama.charAt(0)}</span>
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">{s.nama}</p>
              <p className="text-xs text-muted-foreground">NIS: {s.nis}</p>
            </div>
            <div className="flex items-center gap-2">
              {isComplete(s) ? <CheckCircle className="w-4 h-4 text-primary" /> : <XCircle className="w-4 h-4 text-destructive" />}
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        ))
      )}

      {/* Detail Modal */}
      <Modal open={!!showDetail} onClose={() => setShowDetail(null)} title="Detail Santri">
        {showDetail && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div><span className="text-muted-foreground">NIK:</span> {showDetail.nik}</div>
              <div><span className="text-muted-foreground">NIS:</span> {showDetail.nis}</div>
              <div className="col-span-2"><span className="text-muted-foreground">Nama:</span> {showDetail.nama}</div>
              <div><span className="text-muted-foreground">TTL:</span> {showDetail.ttl || '-'}</div>
              <div className="col-span-2"><span className="text-muted-foreground">Alamat:</span> {showDetail.alamat || '-'}</div>
              <div><span className="text-muted-foreground">Asal Sekolah:</span> {showDetail.asal_sekolah || '-'}</div>
              <div><span className="text-muted-foreground">Hobi:</span> {showDetail.hobi || '-'}</div>
            </div>
            {showDetail.ayah?.nama && <p className="text-xs text-muted-foreground">Ayah: {showDetail.ayah.nama}</p>}
            {showDetail.ibu?.nama && <p className="text-xs text-muted-foreground">Ibu: {showDetail.ibu.nama}</p>}
            <div className="flex gap-2 mt-4">
              <button className="flex-1 sanfiq-btn-secondary text-sm py-3" onClick={() => { setShowDetail(null); openEdit(showDetail); }}>
                <Edit2 className="w-4 h-4 inline mr-1" />Edit
              </button>
              <button className="flex-1 py-3 rounded-2xl bg-destructive text-destructive-foreground font-bold text-sm" onClick={() => deleteSantri(showDetail.id)}>
                <Trash2 className="w-4 h-4 inline mr-1" />Hapus
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Form Modal */}
      <Modal open={showForm} onClose={() => { setShowForm(false); resetForm(); }} title={editing ? 'Edit Santri' : 'Tambah Santri'}>
        <div className="space-y-3">
          <input className="sanfiq-input" placeholder="NIK" value={form.nik} onChange={e => setForm({ ...form, nik: e.target.value })} />
          <input className="sanfiq-input" placeholder="Nama Lengkap" value={form.nama} onChange={e => setForm({ ...form, nama: e.target.value })} />
          <input className="sanfiq-input" placeholder="TTL" value={form.ttl} onChange={e => setForm({ ...form, ttl: e.target.value })} />
          <input className="sanfiq-input" placeholder="Alamat" value={form.alamat} onChange={e => setForm({ ...form, alamat: e.target.value })} />
          <input className="sanfiq-input" placeholder="Asal Sekolah" value={form.asal_sekolah} onChange={e => setForm({ ...form, asal_sekolah: e.target.value })} />
          <input className="sanfiq-input" placeholder="Hobi" value={form.hobi} onChange={e => setForm({ ...form, hobi: e.target.value })} />
          <ParentFields label="DATA AYAH" parent={form.ayah} onChange={ayah => setForm({ ...form, ayah })} />
          <ParentFields label="DATA IBU" parent={form.ibu} onChange={ibu => setForm({ ...form, ibu })} />
          <ParentFields label="DATA WALI (Opsional)" parent={form.wali} onChange={wali => setForm({ ...form, wali })} />
          <button className="sanfiq-btn-primary" onClick={saveSantri}>{editing ? 'Update' : 'Simpan'}</button>
        </div>
      </Modal>
    </div>
  );
};

export default SantriPage;
