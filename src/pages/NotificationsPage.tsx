import React, { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useNotificationStore } from '@/stores/notificationStore';
import { SkeletonList } from '@/components/SkeletonCard';
import EmptyState from '@/components/EmptyState';
import { Bell, Check } from 'lucide-react';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

const NotificationsPage: React.FC = () => {
  const { profile } = useAuthStore();
  const { notifications, fetchNotifications, markAsRead } = useNotificationStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      fetchNotifications(profile.id, profile.role).then(() => setLoading(false));
    }
  }, [profile]);

  if (loading) return <SkeletonList />;

  return (
    <div>
      <h1 className="text-xl font-extrabold text-foreground mb-4">Notifikasi</h1>

      {notifications.length === 0 ? (
        <EmptyState title="Belum ada notifikasi" />
      ) : (
        notifications.map(n => (
          <div key={n.id} className={`sanfiq-card ${!n.is_read ? 'border-l-4 border-l-primary' : ''}`} onClick={() => !n.is_read && markAsRead(n.id)}>
            <div className="flex items-start gap-3">
              <Bell className={`w-5 h-5 mt-0.5 ${n.is_read ? 'text-muted-foreground' : 'text-primary'}`} />
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">{n.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{format(new Date(n.created_at), 'dd MMM yyyy HH:mm', { locale: localeId })}</p>
              </div>
              {!n.is_read && <div className="w-2 h-2 rounded-full bg-primary mt-2" />}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default NotificationsPage;
