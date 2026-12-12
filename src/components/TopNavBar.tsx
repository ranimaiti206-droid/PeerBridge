import React from 'react';
import { usePeerBridge } from '../context/PeerBridgeContext';
import { AppRoute } from '../types';
import { MaterialIcon, PeerBridgeLogo } from './BrandMark';

export const PRIMARY_NAV_LINKS: Array<{
  route: AppRoute;
  label: string;
  icon: string;
}> = [
  { route: 'landing', label: 'Home', icon: 'home' },
  { route: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { route: 'explore', label: 'Explore', icon: 'explore' },
  { route: 'post-request', label: 'Post', icon: 'add_circle' },
  { route: 'messages', label: 'Messages', icon: 'chat_bubble' },
  { route: 'profile', label: 'Profile', icon: 'person' },
];

const MOBILE_BOTTOM_LINKS: Array<{
  route: AppRoute;
  label: string;
  icon: string;
}> = [
  { route: 'landing', label: 'Home', icon: 'home' },
  { route: 'explore', label: 'Explore', icon: 'explore' },
  { route: 'post-request', label: 'Post', icon: 'add_circle' },
  { route: 'messages', label: 'Messages', icon: 'chat_bubble' },
  { route: 'profile', label: 'Profile', icon: 'person' },
];

const SECONDARY_ROUTES: AppRoute[] = [
  'dashboard',
  'explore',
  'post-request',
  'request-detail',
  'activities',
  'messages',
  'profile',
  'notifications',
  'trust-safety',
  'auth',
];

const DEFAULT_FALLBACK_MAP: Partial<Record<AppRoute, AppRoute>> = {
  'request-detail': 'explore',
  dashboard: 'landing',
  auth: 'landing',
};

interface TopNavBarProps {
  pageTitle?: string;
  backFallback?: AppRoute;
  showBrandOnDesktop?: boolean;
  brandTargetRoute?: AppRoute;
  forceShowBack?: boolean;
  hideBack?: boolean;
  rightSlot?: React.ReactNode;
}

export function TopNavBar({
  pageTitle,
  backFallback,
  showBrandOnDesktop = false,
  brandTargetRoute = 'landing',
  forceShowBack,
  hideBack = false,
  rightSlot,
}: TopNavBarProps) {
  const { route, navigate, goBack, unreadMessagesCount } = usePeerBridge();

  const shouldShowBack =
    !hideBack && (forceShowBack !== undefined ? forceShowBack : SECONDARY_ROUTES.includes(route));
  const resolvedFallback = backFallback ?? DEFAULT_FALLBACK_MAP[route] ?? 'dashboard';

  const isNavActive = (itemRoute: AppRoute) => {
    if (itemRoute === 'explore' && route === 'request-detail') return true;
    return route === itemRoute;
  };

  return (
    <header className="sticky top-0 z-30 bg-surface-container-lowest/95 backdrop-blur-sm border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 lg:gap-6">
        {/* Left Zone: Back Button (on secondary pages) + Brand / Page Context */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          {shouldShowBack && (
            <button
              type="button"
              onClick={() => goBack(resolvedFallback)}
              aria-label="Go back"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface-container-lowest text-deep-navy font-label text-label-md hover:bg-surface-container-low hover:border-primary/40 transition-colors duration-state-change cursor-pointer whitespace-nowrap shrink-0"
            >
              <MaterialIcon name="arrow_back" className="text-[18px]" />
              <span>Back</span>
            </button>
          )}

          {showBrandOnDesktop ? (
            <button
              type="button"
              onClick={() => navigate(brandTargetRoute)}
              className="flex items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-DEFAULT cursor-pointer shrink-0"
            >
              <PeerBridgeLogo size="sm" />
              <span className="font-headline text-title-md text-deep-navy whitespace-nowrap">
                PeerBridge
              </span>
            </button>
          ) : (
            <>
              {!shouldShowBack && (
                <button
                  type="button"
                  onClick={() => navigate('landing')}
                  className="lg:hidden flex items-center gap-2 text-left cursor-pointer shrink-0"
                >
                  <PeerBridgeLogo size="sm" />
                  <span className="font-headline text-title-md text-deep-navy whitespace-nowrap">
                    PeerBridge
                  </span>
                </button>
              )}
              {pageTitle && (
                <span
                  className={`font-title text-title-md text-deep-navy truncate max-w-[130px] sm:max-w-[200px] ${
                    !shouldShowBack ? 'hidden lg:inline' : 'inline'
                  }`}
                >
                  {pageTitle}
                </span>
              )}
            </>
          )}
        </div>

        {/* Center Zone: Consistent Primary Navigation Links (Desktop & Tablet) */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4 lg:gap-5">
          {PRIMARY_NAV_LINKS.map((item) => {
            const active = isNavActive(item.route);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => navigate(item.route)}
                aria-current={active ? 'page' : undefined}
                className={`relative inline-flex items-center gap-1.5 py-1.5 font-label text-label-md lg:text-label-lg transition-colors duration-state-change cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-primary after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-primary after:rounded-full'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                {item.route === 'landing' && (
                  <MaterialIcon name="home" className="text-[18px] shrink-0" />
                )}
                <span>{item.label}</span>
                {item.route === 'messages' && unreadMessagesCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-primary-95 text-primary font-label text-label-sm tabular-nums leading-none">
                    {unreadMessagesCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Zone: Mobile Home Shortcut + Screen Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {route !== 'landing' && (
            <button
              type="button"
              onClick={() => navigate('landing')}
              aria-label="Home"
              title="Home (Landing Page)"
              className="md:hidden inline-flex items-center justify-center p-2 rounded-DEFAULT border border-outline-variant bg-surface-container-lowest text-deep-navy hover:bg-surface-container-low hover:text-primary transition-colors duration-state-change cursor-pointer"
            >
              <MaterialIcon name="home" className="text-[20px]" />
            </button>
          )}
          {rightSlot}
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav() {
  const { route, navigate, unreadMessagesCount } = usePeerBridge();

  const isNavActive = (itemRoute: AppRoute) => {
    if (itemRoute === 'explore' && route === 'request-detail') return true;
    return route === itemRoute;
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-container-lowest border-t border-outline-variant flex items-center justify-around py-1.5 px-1"
    >
      {MOBILE_BOTTOM_LINKS.map((item) => {
        const active = isNavActive(item.route);
        return (
          <button
            key={item.route}
            type="button"
            onClick={() => navigate(item.route)}
            aria-current={active ? 'page' : undefined}
            className={`relative flex flex-col items-center gap-0.5 px-2.5 py-1 cursor-pointer whitespace-nowrap shrink-0 ${
              active ? 'text-primary' : 'text-on-surface-variant hover:text-deep-navy'
            }`}
          >
            <span className="relative">
              <MaterialIcon name={item.icon} className="text-[22px]" />
              {item.route === 'messages' && unreadMessagesCount > 0 && (
                <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-primary" />
              )}
            </span>
            <span className="font-label text-label-md">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
