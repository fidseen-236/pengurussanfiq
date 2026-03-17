import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useNotificationStore } from '@/stores/notificationStore';
import { ROLE_MENU } from '@/config/roleMenu';
import { ROLE_LABELS } from '@/types';
import logoImg from '@/assets/logo-attaufiq.png';
import {
  LayoutDashboard, CheckSquare, ClipboardList, Star, Users, UserCog,
  Receipt, Wallet, FileText, ShieldAlert, Calendar, ClipboardCheck,
  Heart, Stethoscope, Sparkles, Bell, User, MessageSquare, Target
} from 'lucide-react';

const ICON_MAP: Record<string, React.FC<any>> = {
  LayoutDashboard, CheckSquare, ClipboardList, Star, Users, UserCog,
  Receipt, Wallet, FileText, ShieldAlert, Calendar, ClipboardCheck,
  Heart, Stethoscope, Sparkles, MessageSquare, Target,
};

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile } = useAuthStore();
  const { unreadCount } = useNotificationStore();
  const location = useLocation();
  const navigate = useNavigate();

  if (!profile) return null;

  const menuItems = ROLE_MENU[profile.role] || [];

  return (
    <div className="min-h-dvh bg-background flex flex-col pb-16">
      {/* Header - Gradient teal */}
      <div className="sanfiq-header">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logoImg} alt="AT-TAUFIQ" className="w-9 h-9 rounded-lg object-contain bg-primary-foreground/10 p-0.5" />
            <div>
              <h2 className="text-sm font-bold text-primary-foreground">{ROLE_LABELS[profile.role]}</h2>
              <p className="text-[10px] text-primary-foreground/70">{profile.nama}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => navigate('/notifications')} className="relative w-9 h-9 rounded-xl bg-primary-foreground/10 flex items-center justify-center">
              <Bell className="w-4 h-4 text-primary-foreground" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[8px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            <button onClick={() => navigate('/profile')} className="w-9 h-9 rounded-xl bg-primary-foreground/10 flex items-center justify-center">
              <User className="w-4 h-4 text-primary-foreground" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 py-3 animate-fade-in">
        {children}
      </div>

      {/* Bottom Navigation */}
      <div className="bottom-nav">
        <div className="flex items-center justify-around py-1.5">
          {menuItems.map(item => {
            const Icon = ICON_MAP[item.icon] || LayoutDashboard;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl transition-all"
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                  isActive ? 'bg-primary/10' : ''
                }`}>
                  <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                </div>
                <span className={`text-[9px] font-semibold ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AppLayout;
