import { UserRole } from '@/types';

export interface MenuItem {
  label: string;
  path: string;
  icon: string;
}

export const ROLE_MENU: Record<UserRole, MenuItem[]> = {
  KETUA_SANTRI: [
    { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
    { label: 'Tugas', path: '/tasks', icon: 'CheckSquare' },
    { label: 'Pesan', path: '/messages', icon: 'MessageSquare' },
    { label: 'Rating', path: '/ratings', icon: 'Star' },
  ],
  WAKIL_KETUA_SANTRI: [
    { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
    { label: 'Tugas', path: '/tasks', icon: 'CheckSquare' },
    { label: 'Pesan', path: '/messages', icon: 'MessageSquare' },
    { label: 'Program', path: '/programs', icon: 'ClipboardList' },
  ],
  SEKRETARIS: [
    { label: 'Santri', path: '/santri', icon: 'Users' },
    { label: 'Akun', path: '/accounts', icon: 'UserCog' },
    { label: 'Program', path: '/programs', icon: 'ClipboardList' },
    { label: 'Tugas', path: '/tasks', icon: 'CheckSquare' },
  ],
  BENDAHARA: [
    { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
    { label: 'Bayar', path: '/payments', icon: 'Receipt' },
    { label: 'Keuangan', path: '/finance', icon: 'Wallet' },
    { label: 'Laporan', path: '/reports', icon: 'FileText' },
  ],
  KEAMANAN: [
    { label: 'Pelanggaran', path: '/violations', icon: 'ShieldAlert' },
    { label: 'Program', path: '/programs', icon: 'ClipboardList' },
    { label: 'Tugas', path: '/tasks', icon: 'CheckSquare' },
    { label: 'Rating', path: '/ratings', icon: 'Star' },
  ],
  PENDIDIKAN: [
    { label: 'Jadwal', path: '/schedule', icon: 'Calendar' },
    { label: 'Absensi', path: '/attendance', icon: 'ClipboardCheck' },
    { label: 'Program', path: '/programs', icon: 'ClipboardList' },
    { label: 'Tugas', path: '/tasks', icon: 'CheckSquare' },
  ],
  UBUDIYAH: [
    { label: 'Jadwal', path: '/schedule', icon: 'Calendar' },
    { label: 'Absensi', path: '/attendance', icon: 'ClipboardCheck' },
    { label: 'Program', path: '/programs', icon: 'ClipboardList' },
    { label: 'Tugas', path: '/tasks', icon: 'CheckSquare' },
  ],
  TATA_BOGA: [
    { label: 'Program', path: '/programs', icon: 'ClipboardList' },
    { label: 'Tugas', path: '/tasks', icon: 'CheckSquare' },
    { label: 'Rating', path: '/ratings', icon: 'Star' },
  ],
  KESEHATAN: [
    { label: 'Kesehatan', path: '/health', icon: 'Heart' },
    { label: 'Periksa', path: '/checkup', icon: 'Stethoscope' },
    { label: 'Program', path: '/programs', icon: 'ClipboardList' },
    { label: 'Tugas', path: '/tasks', icon: 'CheckSquare' },
  ],
  KEBERSIHAN: [
    { label: 'Jadwal', path: '/cleaning', icon: 'Sparkles' },
    { label: 'Program', path: '/programs', icon: 'ClipboardList' },
    { label: 'Tugas', path: '/tasks', icon: 'CheckSquare' },
    { label: 'Rating', path: '/ratings', icon: 'Star' },
  ],
};
