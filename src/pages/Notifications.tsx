import React, { useMemo, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { MaterialIcon } from '../components/BrandMark';
import { usePeerBridge } from '../context/PeerBridgeContext';

type NotifFilter = 'all' | 'response' | 'message' | 'status';

export function Notifications() {
  const {
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    navigate,
  } = usePeerBridge();

  const [filter, setFilter] = useState<NotifFilter>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return notifications;
    return notifications.filter((n) => n.kind === filter);
  }, [notifications, filter]);

  const filterButtons: Array<{ key: NotifFilter; label: string }> = [
    { key: 'all', label: `All (${notifications.length})` },
    { key: 'response', label: 'Response Alerts' },
    { key: 'message', label: 'Messages' },
    { key: 'status', label: 'Status Updates' },
  ];

  return (
    <AppShell mobileTitle="Notifications">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-md text-deep-navy">
              Notifications
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Stay updated on peer offers, messages, and request milestones.
            </p>
          </div>
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="px-4 py-2 rounded-DEFAULT border border-outline-variant bg-surface-container-lowest font-label text-label-lg text-primary hover:bg-primary-95 self-start cursor-pointer"
          >
            Mark all as read
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {filterButtons.map((btn) => {
            const active = filter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => setFilter(btn.key)}
                className={`px-4 py-1.5 rounded-full font-label text-label-md transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-deep-navy'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        {/* Notifications List */}
        <div className="bg-surface-container-lowest rounded-card border border-outline-variant shadow-sm divide-y divide-outline-variant overflow-hidden">
          {filtered.map((n) => {
            const iconStyle =
              n.kind === 'response'
                ? { bg: 'bg-primary-95 text-primary', icon: 'handshake' }
                : n.kind === 'message'
                ? { bg: 'bg-tertiary-95 text-tertiary', icon: 'chat_bubble' }
                : {
                    bg: 'bg-success-container text-on-success-container',
                    icon: n.textPrefix.includes('verified') ? 'verified_user' : 'task_alt',
                  };

            return (
              <article
                key={n.id}
                className={`p-5 flex items-start justify-between gap-4 ${
                  n.unread ? 'bg-primary-95/40' : ''
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={`w-10 h-10 rounded-full ${iconStyle.bg} flex items-center justify-center shrink-0`}
                  >
                    <MaterialIcon name={iconStyle.icon} className="text-[20px]" />
                  </span>
                  <div>
                    <p className="font-body text-body-md text-deep-navy">
                      {n.actor && <strong className="font-label text-label-lg">{n.actor} </strong>}
                      {n.textPrefix}{' '}
                      {n.highlight && (
                        <strong className="font-label text-label-lg">{n.highlight} </strong>
                      )}
                      {n.textSuffix}
                    </p>
                    <p className="font-label text-label-md text-on-surface-variant mt-1">
                      {n.timeAgo} • {n.kindLabel}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {n.unread && (
                    <span
                      className="w-2.5 h-2.5 rounded-full bg-primary"
                      aria-label="Unread"
                    />
                  )}
                  {n.actionLabel && n.actionRoute && (
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        navigate(n.actionRoute!);
                      }}
                      className="font-label text-label-lg text-primary hover:underline cursor-pointer"
                    >
                      {n.actionLabel}
                    </button>
                  )}
                </div>
              </article>
            );
          })}

          {filtered.length === 0 && (
            <div className="p-8 text-center font-body text-body-md text-on-surface-variant">
              No notifications in this category yet.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
