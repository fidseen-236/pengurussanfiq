import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useNotificationStore } from '@/stores/notificationStore';
import { ROLE_MENU } from '@/config/roleMenu';
import { ROLE_LABELS } from '@/types';
import {
  LayoutDashboard, CheckSquare, ClipboardList, Star, Users, UserCog,
  Receipt, Wallet, FileText, ShieldAlert, Calendar, ClipboardCheck,
  Heart, Stethoscope, Sparkles, Bell, LogOut, MessageSquare, Target
} from 'lucide-react';

const ICON_MAP: Record<string, React.FC<any>> = {
  LayoutDashboard, CheckSquare, ClipboardList, Star, Users, UserCog,
  Receipt, Wallet, FileText, ShieldAlert, Calendar, ClipboardCheck,
  Heart, Stethoscope, Sparkles, MessageSquare, Target,
};

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, signOut } = useAuthStore();
  const { unreadCount } = useNotificationStore();
  const location = useLocation();
  const navigate = useNavigate();

  if (!profile) return null;

  const menuItems = ROLE_MENU[profile.role] || [];

  return (
    <div className="min-h-dvh bg-background flex flex-col pb-20">
      {/* Header */}
      <div className="sanfiq-header flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">{ROLE_LABELS[profile.role]}</h2>
          <p className="text-xs text-muted-foreground">{profile.nama}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate('/notifications')} className="relative w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
            <Bell className="w-5 h-5 text-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          <button onClick={signOut} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
            <LogOut className="w-5 h-5 text-foreground" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-5 py-4 animate-fade-in">
        {children}
      </div>

      {/* Bottom Navigation */}
      <div className="bottom-nav">
        <div className="flex items-center justify-around py-2">
          {menuItems.map(item => {
            const Icon = ICON_MAP[item.icon] || LayoutDashboard;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AppLayout;
