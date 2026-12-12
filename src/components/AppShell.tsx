import React from 'react';
import { usePeerBridge } from '../context/PeerBridgeContext';
import { AppRoute } from '../types';
import { MaterialIcon, PeerBridgeLogo, ResilientImage } from './BrandMark';
import { MobileBottomNav, TopNavBar } from './TopNavBar';

interface AppShellProps {
  mobileTitle: string;
  mobileBackTo?: { route: AppRoute; label: string };
  children: React.ReactNode;
}

export function AppShell({ mobileTitle, mobileBackTo, children }: AppShellProps) {
  const {
    route,
    navigate,
    user,
    unreadMessagesCount,
    unreadNotificationsCount,
  } = usePeerBridge();

  const navItems: Array<{
    route: AppRoute;
    label: string;
    icon: string;
    badge?: number;
    badgeTone?: 'primary' | 'tertiary';
  }> = [
    { route: 'landing', label: 'Home', icon: 'home' },
    { route: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { route: 'explore', label: 'Explore Requests', icon: 'explore' },
    { route: 'activities', label: 'My Activities', icon: 'assignment' },
    {
      route: 'messages',
      label: 'Messages',
      icon: 'chat_bubble',
      badge: unreadMessagesCount,
      badgeTone: 'primary',
    },
    {
      route: 'notifications',
      label: 'Notifications',
      icon: 'notifications',
      badge: unreadNotificationsCount,
      badgeTone: 'tertiary',
    },
    { route: 'profile', label: 'Profile', icon: 'person' },
    { route: 'trust-safety', label: 'Trust & Safety', icon: 'verified_user' },
  ];

  const isNavActive = (itemRoute: AppRoute) => {
    if (itemRoute === 'explore' && route === 'request-detail') return true;
    return route === itemRoute;
  };

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-surface-container-lowest border-r border-outline-variant z-30 min-h-screen">
        <div className="p-5 border-b border-outline-variant">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-DEFAULT cursor-pointer"
          >
            <PeerBridgeLogo />
            <div>
              <span className="font-headline text-title-md text-deep-navy block leading-none">
                PeerBridge
              </span>
              <span className="font-label text-label-md text-on-surface-variant">
                BCET Durgapur
              </span>
            </div>
          </button>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={() => navigate('post-request')}
            aria-current={route === 'post-request' ? 'page' : undefined}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-DEFAULT bg-primary text-on-primary shadow-sm hover:bg-primary-container transition-colors duration-state-change cursor-pointer whitespace-nowrap"
          >
            <MaterialIcon name="add_circle" className="text-[18px]" />
            <span className="font-label text-label-lg">Post a Request</span>
          </button>
        </div>

        <nav aria-label="Sidebar" className="flex-1 px-3 py-2 flex flex-col gap-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = isNavActive(item.route);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => navigate(item.route)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-DEFAULT font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
                  active
                    ? 'bg-primary-95 text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-deep-navy'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <MaterialIcon name={item.icon} className="text-[20px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-label-md tabular-nums shrink-0 ${
                      item.badgeTone === 'primary'
                        ? 'bg-primary text-on-primary'
                        : 'bg-tertiary-95 text-tertiary'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-outline-variant flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('profile')}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          >
            <ResilientImage
              src={user.avatar}
              alt={user.name}
              fallbackName={user.name}
              className="w-9 h-9 rounded-full object-cover border border-outline-variant shrink-0"
            />
            <div className="min-w-0">
              <p className="font-label text-label-lg text-deep-navy truncate">{user.name}</p>
              <p className="font-label text-label-md text-on-surface-variant truncate">
                {user.departmentShort} • {user.semesterShort}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => navigate('auth')}
            aria-label="Sign out"
            className="p-2 rounded-DEFAULT text-on-surface-variant hover:bg-surface-container-low hover:text-deep-navy cursor-pointer shrink-0"
          >
            <MaterialIcon name="logout" className="text-[18px]" />
          </button>
        </div>
      </aside>

      {/* Main Content Area with Consistent Top Navigation Bar */}
      <div className="lg:pl-64 pb-20 md:pb-10 min-h-screen flex flex-col">
        <TopNavBar
          pageTitle={mobileTitle}
          backFallback={mobileBackTo?.route}
          rightSlot={
            <>
              <button
                type="button"
                onClick={() => navigate('activities')}
                aria-label="My Activities"
                title="My Activities"
                aria-current={route === 'activities' ? 'page' : undefined}
                className={`lg:hidden p-2 rounded-DEFAULT transition-colors duration-state-change cursor-pointer ${
                  route === 'activities'
                    ? 'bg-primary-95 text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-deep-navy'
                }`}
              >
                <MaterialIcon name="assignment" className="text-[20px]" />
              </button>
              <button
                type="button"
                onClick={() => navigate('notifications')}
                aria-label="Notifications"
                className="relative p-2 rounded-DEFAULT text-on-surface-variant hover:bg-surface-container-low hover:text-deep-navy cursor-pointer"
              >
                <MaterialIcon name="notifications" className="text-[22px]" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-tertiary" />
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate('profile')}
                aria-label="Profile"
                className="cursor-pointer shrink-0"
              >
                <ResilientImage
                  src={user.avatar}
                  alt={user.name}
                  fallbackName={user.name}
                  className="w-8 h-8 rounded-full object-cover border border-outline-variant"
                />
              </button>
            </>
          }
        />

        <main className="flex-1">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}

