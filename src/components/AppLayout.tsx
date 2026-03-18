import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useNotificationStore } from '@/stores/notificationStore';
import { ROLE_MENU } from '@/config/roleMenu';
import { ROLE_LABELS } from '@/types';
import logoImg from '@/assets/logo-attaufiq.png';
import { sounds } from '@/utils/sounds';
import {
  LayoutDashboard, CheckSquare, ClipboardList, Star, Users, UserCog,
  Receipt, Wallet, FileText, ShieldAlert, Calendar, ClipboardCheck,
  Heart, Stethoscope, Sparkles, Bell, User, MessageSquare, Target,
  ChevronRight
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

  const handleNav = (path: string) => {
    if (location.pathname !== path) {
      sounds.tap();
      navigate(path);
    }
  };

  return (
    <div className="min-h-dvh bg-background flex flex-col pb-20">
      {/* Header - Glass teal */}
      <div className="sanfiq-header">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary-foreground/15 p-1 flex items-center justify-center backdrop-blur-sm">
              <img src={logoImg} alt="AT-TAUFIQ" className="w-8 h-8 object-contain" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-primary-foreground tracking-tight">{ROLE_LABELS[profile.role]}</h2>
              <p className="text-[10px] text-primary-foreground/60 font-medium">{profile.nama}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => handleNav('/notifications')} 
                    className="relative w-10 h-10 rounded-2xl bg-primary-foreground/10 flex items-center justify-center transition-all active:scale-90 backdrop-blur-sm">
              <Bell className="w-[18px] h-[18px] text-primary-foreground" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center px-1 animate-bounce-in">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            <button onClick={() => handleNav('/profile')} 
                    className="w-10 h-10 rounded-2xl bg-primary-foreground/10 flex items-center justify-center transition-all active:scale-90 backdrop-blur-sm">
              <User className="w-[18px] h-[18px] text-primary-foreground" />
            </button>
          </div>
        </div>
      </div>

      {/* Content with page transition */}
      <div className="flex-1 px-4 py-4 page-enter" key={location.pathname}>
        {children}
      </div>

      {/* Footer */}
      <div className="text-center py-3 px-4 mb-16">
        <p className="text-[10px] text-muted-foreground/50 font-medium">©Copyright 2026 By Sekretaris Ganteng</p>
      </div>

      {/* Bottom Navigation - iOS style */}
      <div className="bottom-nav">
        <div className="flex items-center justify-around py-1">
          {menuItems.map(item => {
            const Icon = ICON_MAP[item.icon] || LayoutDashboard;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl transition-all duration-300 active:scale-90"
              >
                <div className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                  isActive 
                    ? 'bg-primary text-primary-foreground shadow-lg' 
                    : 'text-muted-foreground'
                }`}
                style={isActive ? { boxShadow: '0 4px 14px -3px hsl(174 65% 36% / 0.4)' } : {}}>
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <span className={`text-[9px] font-semibold transition-all duration-300 ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AppLayout;
