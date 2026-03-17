-- =============================================
-- PENGURUS SANFIQ - Complete Database Schema
-- Pesantren AT-TAUFIQ
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create user_role enum
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM (
    'KETUA_SANTRI', 'WAKIL_KETUA_SANTRI', 'SEKRETARIS', 'BENDAHARA',
    'KEAMANAN', 'PENDIDIKAN', 'UBUDIYAH', 'TATA_BOGA', 'KESEHATAN', 'KEBERSIHAN'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. PROFILES table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  nama TEXT NOT NULL,
  role user_role NOT NULL,
  no_wa TEXT UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT FALSE,
  otp_code TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles RLS: users can read all profiles, update own
CREATE POLICY "Anyone can read profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
-- Allow sekretaris to manage all profiles
CREATE POLICY "Sekretaris can update all profiles" ON public.profiles FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'SEKRETARIS')
);
CREATE POLICY "Sekretaris can delete profiles" ON public.profiles FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'SEKRETARIS')
);

-- 4. SANTRI table
CREATE TABLE IF NOT EXISTS public.santri (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  nik TEXT UNIQUE NOT NULL,
  nis TEXT UNIQUE NOT NULL,
  nama TEXT NOT NULL,
  ttl TEXT,
  alamat TEXT,
  asal_sekolah TEXT,
  hobi TEXT,
  ayah JSONB DEFAULT '{}',
  ibu JSONB DEFAULT '{}',
  wali JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.santri ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can read santri" ON public.santri FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert santri" ON public.santri FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update santri" ON public.santri FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete santri" ON public.santri FOR DELETE TO authenticated USING (true);

-- 5. KEUANGAN table
CREATE TABLE IF NOT EXISTS public.keuangan (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('masuk', 'keluar')),
  nominal NUMERIC NOT NULL,
  keterangan TEXT,
  tanggal DATE DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES public.profiles(id)
);

ALTER TABLE public.keuangan ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read keuangan" ON public.keuangan FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert keuangan" ON public.keuangan FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update keuangan" ON public.keuangan FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete keuangan" ON public.keuangan FOR DELETE TO authenticated USING (true);

-- 6. PEMBAYARAN table
CREATE TABLE IF NOT EXISTS public.pembayaran (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  santri_id UUID REFERENCES public.santri(id) ON DELETE CASCADE,
  nominal NUMERIC NOT NULL,
  tanggal DATE DEFAULT CURRENT_DATE,
  status TEXT DEFAULT 'PENDING' CHECK (status IN ('LUNAS', 'PENDING')),
  bukti_url TEXT
);

ALTER TABLE public.pembayaran ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read pembayaran" ON public.pembayaran FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert pembayaran" ON public.pembayaran FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update pembayaran" ON public.pembayaran FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete pembayaran" ON public.pembayaran FOR DELETE TO authenticated USING (true);

-- 7. PELANGGARAN table
CREATE TABLE IF NOT EXISTS public.pelanggaran (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  santri_id UUID REFERENCES public.santri(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL,
  poin INTEGER NOT NULL,
  tindakan TEXT,
  tanggal DATE DEFAULT CURRENT_DATE
);

ALTER TABLE public.pelanggaran ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read pelanggaran" ON public.pelanggaran FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert pelanggaran" ON public.pelanggaran FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update pelanggaran" ON public.pelanggaran FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete pelanggaran" ON public.pelanggaran FOR DELETE TO authenticated USING (true);

-- 8. JADWAL table
CREATE TABLE IF NOT EXISTS public.jadwal (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('harian', 'mingguan', 'bulanan')),
  hari TEXT,
  jam TEXT,
  kegiatan TEXT NOT NULL,
  tempat TEXT,
  ustad TEXT
);

ALTER TABLE public.jadwal ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read jadwal" ON public.jadwal FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert jadwal" ON public.jadwal FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update jadwal" ON public.jadwal FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete jadwal" ON public.jadwal FOR DELETE TO authenticated USING (true);

-- 9. ABSENSI table
CREATE TABLE IF NOT EXISTS public.absensi (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  santri_id UUID REFERENCES public.santri(id) ON DELETE CASCADE,
  tanggal DATE DEFAULT CURRENT_DATE,
  status TEXT NOT NULL CHECK (status IN ('hadir', 'izin', 'sakit', 'alfa'))
);

ALTER TABLE public.absensi ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read absensi" ON public.absensi FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert absensi" ON public.absensi FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update absensi" ON public.absensi FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete absensi" ON public.absensi FOR DELETE TO authenticated USING (true);

-- 10. KESEHATAN table
CREATE TABLE IF NOT EXISTS public.kesehatan (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  santri_id UUID REFERENCES public.santri(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('sakit', 'sembuh')),
  keterangan TEXT,
  tanggal DATE DEFAULT CURRENT_DATE
);

ALTER TABLE public.kesehatan ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read kesehatan" ON public.kesehatan FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert kesehatan" ON public.kesehatan FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update kesehatan" ON public.kesehatan FOR UPDATE TO authenticated USING (true);

-- 11. PEMERIKSAAN table
CREATE TABLE IF NOT EXISTS public.pemeriksaan (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  santri_id UUID REFERENCES public.santri(id) ON DELETE CASCADE,
  bb NUMERIC,
  tb NUMERIC,
  tht TEXT,
  vitamin_c BOOLEAN DEFAULT FALSE,
  tanggal DATE DEFAULT CURRENT_DATE
);

ALTER TABLE public.pemeriksaan ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read pemeriksaan" ON public.pemeriksaan FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert pemeriksaan" ON public.pemeriksaan FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update pemeriksaan" ON public.pemeriksaan FOR UPDATE TO authenticated USING (true);

-- 12. PROGRAM table
CREATE TABLE IF NOT EXISTS public.program (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  role user_role NOT NULL,
  isi TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.program ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read program" ON public.program FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert program" ON public.program FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update program" ON public.program FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete program" ON public.program FOR DELETE TO authenticated USING (true);

-- 13. TASKS table
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  dari_role user_role NOT NULL,
  ke_role user_role NOT NULL,
  isi TEXT NOT NULL,
  status TEXT DEFAULT 'TODO' CHECK (status IN ('TODO', 'DOING', 'DONE')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read tasks" ON public.tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert tasks" ON public.tasks FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update tasks" ON public.tasks FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete tasks" ON public.tasks FOR DELETE TO authenticated USING (true);

-- 14. RATING table
CREATE TABLE IF NOT EXISTS public.rating (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  dari_role user_role NOT NULL,
  ke_role user_role NOT NULL,
  bintang INTEGER NOT NULL CHECK (bintang >= 1 AND bintang <= 5),
  komentar TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.rating ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read rating" ON public.rating FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert rating" ON public.rating FOR INSERT TO authenticated WITH CHECK (true);

-- 15. NOTIFICATIONS table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT,
  target_role user_role,
  target_user UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read notifications" ON public.notifications FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update notifications" ON public.notifications FOR UPDATE TO authenticated USING (true);

-- 16. SARAN / PESAN (Messages) table
CREATE TABLE IF NOT EXISTS public.saran (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  dari_user UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  dari_role user_role NOT NULL,
  ke_role user_role,
  isi TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.saran ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read saran" ON public.saran FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert saran" ON public.saran FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can delete saran" ON public.saran FOR DELETE TO authenticated USING (true);

-- 17. ANGGARAN (Budget) table
CREATE TABLE IF NOT EXISTS public.anggaran (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  nama TEXT NOT NULL,
  nominal NUMERIC NOT NULL,
  deadline DATE,
  target TEXT,
  terealisasi NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'AKTIF' CHECK (status IN ('AKTIF', 'SELESAI', 'BATAL')),
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.anggaran ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read anggaran" ON public.anggaran FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert anggaran" ON public.anggaran FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update anggaran" ON public.anggaran FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete anggaran" ON public.anggaran FOR DELETE TO authenticated USING (true);

-- 18. Enable Realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- 19. Allow unauthenticated profile insert during registration
-- (needed because the profile is created right after signup, before email verification)
CREATE POLICY "Allow insert during registration" ON public.profiles
  FOR INSERT WITH CHECK (true);

-- Done! All tables created with RLS policies.
-- You can now use the PENGURUS SANFIQ application.
