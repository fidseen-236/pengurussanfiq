export type UserRole =
  | 'KETUA_SANTRI' | 'WAKIL_KETUA_SANTRI' | 'SEKRETARIS' | 'BENDAHARA'
  | 'KEAMANAN' | 'PENDIDIKAN' | 'UBUDIYAH' | 'TATA_BOGA' | 'KESEHATAN' | 'KEBERSIHAN';

export const ROLE_LABELS: Record<UserRole, string> = {
  KETUA_SANTRI: 'Ketua Santri',
  WAKIL_KETUA_SANTRI: 'Wakil Ketua Santri',
  SEKRETARIS: 'Sekretaris',
  BENDAHARA: 'Bendahara',
  KEAMANAN: 'Keamanan',
  PENDIDIKAN: 'Pendidikan',
  UBUDIYAH: 'Ubudiyah',
  TATA_BOGA: 'Tata Boga',
  KESEHATAN: 'Kesehatan',
  KEBERSIHAN: 'Kebersihan',
};

export interface Profile {
  id: string;
  nama: string;
  role: UserRole;
  no_wa: string;
  is_active: boolean;
  otp_code?: string;
  created_at: string;
}

export interface Santri {
  id: string;
  nik: string;
  nis: string;
  nama: string;
  ttl?: string;
  alamat?: string;
  asal_sekolah?: string;
  hobi?: string;
  ayah?: ParentData;
  ibu?: ParentData;
  wali?: ParentData;
  created_at: string;
}

export interface ParentData {
  nama?: string;
  ttl?: string;
  alamat?: string;
  no_hp?: string;
  pendidikan?: string;
  pekerjaan?: string;
  penghasilan?: string;
}

export interface Keuangan {
  id: string;
  type: 'masuk' | 'keluar';
  nominal: number;
  keterangan?: string;
  tanggal: string;
  created_by?: string;
}

export interface Pembayaran {
  id: string;
  santri_id: string;
  nominal: number;
  tanggal: string;
  status: 'LUNAS' | 'PENDING';
  bukti_url?: string;
  santri?: Santri;
}

export interface Pelanggaran {
  id: string;
  santri_id: string;
  jenis: string;
  poin: number;
  tindakan?: string;
  tanggal: string;
  santri?: Santri;
}

export interface Jadwal {
  id: string;
  type: 'harian' | 'mingguan' | 'bulanan';
  hari?: string;
  jam?: string;
  kegiatan: string;
  tempat?: string;
  ustad?: string;
}

export interface Absensi {
  id: string;
  santri_id: string;
  tanggal: string;
  status: 'hadir' | 'izin' | 'sakit' | 'alfa';
  santri?: Santri;
}

export interface Kesehatan {
  id: string;
  santri_id: string;
  status: 'sakit' | 'sembuh';
  keterangan?: string;
  tanggal: string;
  santri?: Santri;
}

export interface Pemeriksaan {
  id: string;
  santri_id: string;
  bb?: number;
  tb?: number;
  tht?: string;
  vitamin_c?: boolean;
  tanggal: string;
  santri?: Santri;
}

export interface Program {
  id: string;
  role: UserRole;
  isi: string;
  created_at: string;
}

export interface Task {
  id: string;
  dari_role: UserRole;
  ke_role: UserRole;
  isi: string;
  status: 'TODO' | 'DOING' | 'DONE';
  created_at: string;
}

export interface Rating {
  id: string;
  dari_role: UserRole;
  ke_role: UserRole;
  bintang: number;
  komentar?: string;
  created_at: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  target_role?: UserRole;
  target_user?: string;
  is_read: boolean;
  created_at: string;
}

export interface Saran {
  id: string;
  dari_user: string;
  dari_role: UserRole;
  ke_role?: UserRole;
  isi: string;
  created_at: string;
}

export interface Anggaran {
  id: string;
  nama: string;
  nominal: number;
  deadline?: string;
  target?: string;
  terealisasi: number;
  status: 'AKTIF' | 'SELESAI' | 'BATAL';
  created_by?: string;
  created_at: string;
}
