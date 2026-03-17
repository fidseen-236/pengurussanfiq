import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { Profile, UserRole } from '@/types';

interface AuthState {
  user: any | null;
  profile: Profile | null;
  loading: boolean;
  setUser: (user: any) => void;
  setProfile: (profile: Profile | null) => void;
  fetchProfile: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  loading: true,
  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
  fetchProfile: async (id: string) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', id).single();
    set({ profile: data as Profile | null, loading: false });
  },
  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, profile: null });
  },
  initialize: async () => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const user = session?.user ?? null;
      set({ user });
      if (user) {
        // Use setTimeout to avoid Supabase deadlock
        setTimeout(() => get().fetchProfile(user.id), 0);
      } else {
        set({ profile: null, loading: false });
      }
    });
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      set({ user: session.user });
      await get().fetchProfile(session.user.id);
    } else {
      set({ loading: false });
    }
  },
}));
