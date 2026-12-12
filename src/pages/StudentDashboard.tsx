import React from 'react';
import { AppShell } from '../components/AppShell';
import { MaterialIcon, ResilientImage } from '../components/BrandMark';
import { usePeerBridge } from '../context/PeerBridgeContext';

export function StudentDashboard() {
  const { user, requests, offers, activities, notifications, navigate } = usePeerBridge();

  const firstName = user.name.split(' ')[0] || 'Student';
  const myRequestsCount = requests.filter((r) => r.isOwnRequest).length;
  const incomingOffers = offers.filter((o) => o.direction === 'incoming');
  const offersCount = incomingOffers.length;
  const uniqueIncomingPeers = new Set(incomingOffers.map((o) => o.helperName)).size;
  const awaitingReviewCount = requests.filter(
    (r) =>
      r.isOwnRequest &&
      offers.some((o) => o.requestId === r.id && o.status === 'Offer Pending')
  ).length;
  const recommended = requests.filter((r) => !r.isOwnRequest).slice(0, 2);
  const recentNotifs = notifications.slice(0, 3);

  return (
    <AppShell mobileTitle="Dashboard">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-8">
        {/* Welcome & Profile Summary */}
        <section className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <ResilientImage
              src={user.avatar}
              alt={user.name}
              fallbackName={user.name}
              className="w-16 h-16 rounded-full object-cover border-2 border-primary-90 shrink-0"
            />
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline text-headline-lg-mobile lg:text-headline-md text-deep-navy">
                  Welcome back, {firstName}!
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                  <MaterialIcon name="verified" className="text-[14px]" />
                  Verified BCET
                </span>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                {user.department.replace(/\s*\([^)]*\)/, '')} • {user.semester} •{' '}
                <span className="font-mono text-mono-md text-deep-navy">{user.rollNumber}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('profile')}
              className="px-4 py-2 rounded-DEFAULT border border-outline-variant text-deep-navy font-label text-label-lg hover:bg-surface-container-low transition-colors duration-state-change cursor-pointer"
            >
              Edit Profile
            </button>
            <button
              type="button"
              onClick={() => navigate('post-request')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change cursor-pointer"
            >
              <MaterialIcon name="add" className="text-[18px]" />
              <span>Post a Request</span>
            </button>
          </div>
        </section>

        {/* Statistics Grid */}
        <section aria-label="Your statistics" className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex items-center justify-between gap-4">
            <div>
              <p className="font-label text-label-md text-on-surface-variant">Active Requests</p>
              <p className="font-headline text-headline-lg text-deep-navy tabular-nums mt-1">
                {myRequestsCount}
              </p>
              <p className="font-label text-label-md text-primary mt-1">
                {awaitingReviewCount} awaiting offer review
              </p>
            </div>
            <div className="w-12 h-12 rounded-DEFAULT bg-primary-95 text-primary flex items-center justify-center shrink-0">
              <MaterialIcon name="pending_actions" className="text-[24px]" />
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex items-center justify-between gap-4">
            <div>
              <p className="font-label text-label-md text-on-surface-variant">Offers Received</p>
              <p className="font-headline text-headline-lg text-deep-navy tabular-nums mt-1">
                {offersCount}
              </p>
              <p className="font-label text-label-md text-tertiary mt-1">
                From {uniqueIncomingPeers} BCET {uniqueIncomingPeers === 1 ? 'peer' : 'peers'}
              </p>
            </div>
            <div className="w-12 h-12 rounded-DEFAULT bg-tertiary-95 text-tertiary flex items-center justify-center shrink-0">
              <MaterialIcon name="handshake" className="text-[24px]" />
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex items-center justify-between gap-4">
            <div>
              <p className="font-label text-label-md text-on-surface-variant">Completed Tasks</p>
              <p className="font-headline text-headline-lg text-deep-navy tabular-nums mt-1">
                {user.completedHelp + activities.filter((a) => a.status === 'Completed').length - 2}
              </p>
              <p className="font-label text-label-md text-success mt-1">
                {user.rating.toFixed(1)} ★ average rating
              </p>
            </div>
            <div className="w-12 h-12 rounded-DEFAULT bg-success-container text-on-success-container flex items-center justify-center shrink-0">
              <MaterialIcon name="task_alt" className="text-[24px]" />
            </div>
          </div>
        </section>

        {/* Quick Actions */}
        <section aria-label="Quick actions" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => navigate('post-request')}
            className="text-left bg-surface-container-lowest rounded-card border border-outline-variant p-4 shadow-sm hover:border-primary-container transition-colors duration-state-change flex items-center gap-3 cursor-pointer"
          >
            <span className="w-10 h-10 rounded-DEFAULT bg-primary-95 text-primary flex items-center justify-center shrink-0">
              <MaterialIcon name="add_circle" className="text-[20px]" />
            </span>
            <span className="font-title text-title-md text-deep-navy">Post a Request</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('explore')}
            className="text-left bg-surface-container-lowest rounded-card border border-outline-variant p-4 shadow-sm hover:border-primary-container transition-colors duration-state-change flex items-center gap-3 cursor-pointer"
          >
            <span className="w-10 h-10 rounded-DEFAULT bg-tertiary-95 text-tertiary flex items-center justify-center shrink-0">
              <MaterialIcon name="search" className="text-[20px]" />
            </span>
            <span className="font-title text-title-md text-deep-navy">Explore Requests</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('messages')}
            className="text-left bg-surface-container-lowest rounded-card border border-outline-variant p-4 shadow-sm hover:border-primary-container transition-colors duration-state-change flex items-center gap-3 cursor-pointer"
          >
            <span className="w-10 h-10 rounded-DEFAULT bg-primary-95 text-primary flex items-center justify-center shrink-0">
              <MaterialIcon name="chat" className="text-[20px]" />
            </span>
            <span className="font-title text-title-md text-deep-navy min-w-0">Open Messages</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('activities')}
            className="text-left bg-surface-container-lowest rounded-card border border-outline-variant p-4 shadow-sm hover:border-primary-container transition-colors duration-state-change flex items-center gap-3 cursor-pointer"
          >
            <span className="w-10 h-10 rounded-DEFAULT bg-surface-container-low text-deep-navy flex items-center justify-center shrink-0">
              <MaterialIcon name="checklist" className="text-[20px]" />
            </span>
            <span className="font-title text-title-md text-deep-navy">Track Activities</span>
          </button>
        </section>

        {/* Two Column Split: Recommended Requests & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Recommended Requests */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-deep-navy">
                Recommended for {user.departmentShort} • {user.semesterShort}
              </h2>
              <button
                type="button"
                onClick={() => navigate('explore')}
                className="font-label text-label-lg text-primary hover:underline cursor-pointer"
              >
                See all
              </button>
            </div>

            <div className="flex flex-col gap-4">
              {recommended.map((req) => (
                <article
                  key={req.id}
                  className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-95 text-primary font-label text-label-md">
                        {req.category}
                      </span>
                      <h3 className="font-title text-title-md text-deep-navy mt-2">{req.title}</h3>
                    </div>
                    {req.compensationType === 'paid' ? (
                      <span className="px-3 py-1 rounded-full bg-tertiary-95 text-tertiary font-mono text-mono-md tabular-nums shrink-0">
                        ₹{req.budgetInr}
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0">
                        Voluntary
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant">{req.summary}</p>
                  <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <ResilientImage
                        src={req.requesterAvatar}
                        alt={req.requesterName}
                        fallbackName={req.requesterName}
                        className="w-7 h-7 rounded-full object-cover shrink-0"
                      />
                      <span className="font-label text-label-md text-on-surface-variant truncate">
                        {req.requesterName} • {req.requesterDept} {req.requesterSem} •{' '}
                        {req.deadlineLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('request-detail', { requestId: req.id })}
                      className="px-3.5 py-1.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors duration-state-change cursor-pointer shrink-0"
                    >
                      Apply to Help
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Recent Activity */}
          <section className="lg:col-span-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-deep-navy">Recent Activity</h2>
              <button
                type="button"
                onClick={() => navigate('notifications')}
                className="font-label text-label-lg text-primary hover:underline cursor-pointer"
              >
                All alerts
              </button>
            </div>

            <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col gap-4">
              {recentNotifs.map((n, index) => {
                const iconConfig =
                  n.kind === 'response'
                    ? { bg: 'bg-primary-95 text-primary', icon: 'person_add' }
                    : n.kind === 'message'
                    ? { bg: 'bg-tertiary-95 text-tertiary', icon: 'chat_bubble' }
                    : { bg: 'bg-success-container text-on-success-container', icon: 'star' };

                return (
                  <div
                    key={n.id}
                    className={`flex items-start gap-3 ${
                      index < recentNotifs.length - 1 ? 'pb-4 border-b border-outline-variant' : ''
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-full ${iconConfig.bg} flex items-center justify-center shrink-0`}
                    >
                      <MaterialIcon name={iconConfig.icon} className="text-[18px]" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-body text-body-md text-deep-navy">
                        {n.actor && <span className="font-label text-label-lg">{n.actor} </span>}
                        {n.textPrefix}{' '}
                        {n.highlight && (
                          <span className="font-label text-label-lg">{n.highlight} </span>
                        )}
                        {n.textSuffix}
                      </p>
                      <p className="font-label text-label-md text-on-surface-variant mt-0.5">
                        {n.timeAgo}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
