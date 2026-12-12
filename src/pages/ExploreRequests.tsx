import React, { useMemo, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { MaterialIcon, ResilientImage } from '../components/BrandMark';
import { usePeerBridge } from '../context/PeerBridgeContext';

const CATEGORY_CHIPS = [
  { label: 'All Categories', value: 'all' },
  { label: 'Academic Help', value: 'Academic Help' },
  { label: 'Notes Sharing', value: 'Notes Sharing' },
  { label: 'Project Guidance', value: 'Project Guidance' },
  { label: 'Design & Presentation', value: 'Design & Presentation' },
  { label: 'Coding & Technical Help', value: 'Coding & Technical Help' },
  { label: 'Campus Assistance', value: 'Campus Assistance' },
  { label: 'Other', value: 'Other' },
];

export function ExploreRequests() {
  const {
    requests,
    navigate,
    exploreCategoryFilter,
    setExploreCategoryFilter,
  } = usePeerBridge();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [deadlineFilter, setDeadlineFilter] = useState<'all' | 'today' | 'week'>('all');
  const [viewMode, setViewMode] = useState<'live' | 'loading' | 'empty'>('live');

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((req) => {
      const matchCat =
        exploreCategoryFilter === 'all' || req.category === exploreCategoryFilter;
      const matchType = typeFilter === 'all' || req.compensationType === typeFilter;
      const matchDead = deadlineFilter === 'all' || req.deadlineBucket === deadlineFilter;
      const matchText =
        !q ||
        req.title.toLowerCase().includes(q) ||
        req.summary.toLowerCase().includes(q) ||
        req.category.toLowerCase().includes(q) ||
        req.requesterName.toLowerCase().includes(q) ||
        req.requesterDept.toLowerCase().includes(q);
      return matchCat && matchType && matchDead && matchText;
    });
  }, [requests, exploreCategoryFilter, typeFilter, deadlineFilter, searchQuery]);

  const effectiveState =
    viewMode === 'loading'
      ? 'loading'
      : viewMode === 'empty' || filteredRequests.length === 0
      ? 'empty'
      : 'live';

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setDeadlineFilter('all');
    setExploreCategoryFilter('all');
    setViewMode('live');
  };

  return (
    <AppShell mobileTitle="Explore Requests">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-md text-deep-navy">
              Explore Campus Requests
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Find verified BCET peers who need your skills or campus support.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-label text-label-md text-on-surface-variant">View State:</span>
            {(['live', 'loading', 'empty'] as const).map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`px-3 py-1.5 rounded-DEFAULT font-label text-label-md capitalize transition-colors duration-state-change cursor-pointer ${
                    active
                      ? 'bg-primary-95 text-primary'
                      : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-deep-navy'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Filter Bar */}
        <section className="bg-surface-container-lowest rounded-card border border-outline-variant p-4 sm:p-5 shadow-sm flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative flex items-center">
              <MaterialIcon
                name="search"
                className="text-[20px] text-on-surface-variant absolute left-3.5 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (viewMode !== 'live') setViewMode('live');
                }}
                placeholder="Search by topic, subject, or department (e.g. DBMS, React, Notes)..."
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest pl-10 pr-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as 'all' | 'free' | 'paid');
                  if (viewMode !== 'live') setViewMode('live');
                }}
                aria-label="Filter by free or paid"
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
              >
                <option value="all">All Budgets (Free &amp; Paid)</option>
                <option value="free">Voluntary / Free Only</option>
                <option value="paid">Paid Budget Only</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={deadlineFilter}
                onChange={(e) => {
                  setDeadlineFilter(e.target.value as 'all' | 'today' | 'week');
                  if (viewMode !== 'live') setViewMode('live');
                }}
                aria-label="Filter by deadline"
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
              >
                <option value="all">Any Deadline</option>
                <option value="today">Due Today / Tomorrow</option>
                <option value="week">Due This Week</option>
              </select>
            </div>
          </div>

          {/* Category Chips */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filters">
            {CATEGORY_CHIPS.map((chip) => {
              const active = exploreCategoryFilter === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => {
                    setExploreCategoryFilter(chip.value);
                    if (viewMode !== 'live') setViewMode('live');
                  }}
                  className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors duration-state-change cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-primary-95 hover:text-primary'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Live Request Cards Grid */}
        {effectiveState === 'live' && (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {filteredRequests.map((req) => (
              <article
                key={req.id}
                className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col justify-between gap-4 h-full"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-primary-95 text-primary font-label text-label-md">
                      {req.category}
                    </span>
                    {req.compensationType === 'paid' ? (
                      <span className="px-3 py-1 rounded-full bg-tertiary-95 text-tertiary font-mono text-mono-md tabular-nums">
                        ₹{req.budgetInr}
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                        Voluntary
                      </span>
                    )}
                  </div>
                  <h2 className="font-title text-title-md text-deep-navy">{req.title}</h2>
                  <p className="font-body text-body-md text-on-surface-variant">{req.summary}</p>
                </div>

                <div className="pt-4 border-t border-outline-variant flex flex-col gap-3">
                  <div className="flex items-center justify-between text-on-surface-variant font-label text-label-md">
                    <span>{req.postedAgo}</span>
                    <span className={req.deadlineBucket === 'today' ? 'text-warning' : ''}>
                      {req.deadlineLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ResilientImage
                        src={req.requesterAvatar}
                        alt={req.requesterName}
                        fallbackName={req.requesterName}
                        className="w-8 h-8 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-label text-label-md text-deep-navy truncate">
                          {req.requesterName}
                        </p>
                        <p className="font-label text-label-md text-on-surface-variant truncate">
                          {req.requesterDept} • {req.requesterSem}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('request-detail', { requestId: req.id })}
                      className="px-3.5 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors duration-state-change cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}

        {/* Loading Skeleton State */}
        {effectiveState === 'loading' && (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 flex flex-col gap-4 animate-pulse"
              >
                <div className="flex justify-between">
                  <div className="h-6 w-28 rounded-full bg-surface-container" />
                  <div className="h-6 w-14 rounded-full bg-surface-container" />
                </div>
                <div className="h-5 w-3/4 rounded bg-surface-container" />
                <div className="h-12 w-full rounded bg-surface-container-low" />
                <div className="h-8 w-full rounded bg-surface-container" />
              </div>
            ))}
          </section>
        )}

        {/* Empty State */}
        {effectiveState === 'empty' && (
          <section className="bg-surface-container-lowest rounded-card border border-outline-variant p-12 text-center flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary-95 text-primary flex items-center justify-center">
              <MaterialIcon name="search_off" className="text-[28px]" />
            </div>
            <h2 className="font-headline text-title-lg text-deep-navy">
              No matching requests found
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-md">
              Try clearing your category or budget filters, or post your own request to get help
              from BCET peers.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-DEFAULT border border-outline-variant font-label text-label-lg text-deep-navy hover:bg-surface-container-low cursor-pointer"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={() => navigate('post-request')}
                className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container cursor-pointer"
              >
                Post a Request
              </button>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
