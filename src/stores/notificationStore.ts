import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { Notification } from '@/types';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  fetchNotifications: (userId: string, role: string) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  subscribeRealtime: (userId: string, role: string) => () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  fetchNotifications: async (userId, role) => {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .or(`target_user.eq.${userId},target_role.eq.${role},target_role.is.null`)
      .order('created_at', { ascending: false })
      .limit(50);
    const notifs = (data || []) as Notification[];
    set({ notifications: notifs, unreadCount: notifs.filter(n => !n.is_read).length });
  },
  markAsRead: async (id) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    set(state => ({
      notifications: state.notifications.map(n => n.id === id ? { ...n, is_read: true } : n),
      unreadCount: Math.max(0, state.unreadCount - 1),
    }));
  },
  subscribeRealtime: (userId, role) => {
    const channel = supabase
      .channel('notifications-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
        const notif = payload.new as Notification;
        if (!notif.target_role || notif.target_role === role || notif.target_user === userId) {
          set(state => ({
            notifications: [notif, ...state.notifications],
            unreadCount: state.unreadCount + 1,
          }));
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  },
}));
