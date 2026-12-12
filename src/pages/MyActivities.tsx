import React, { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { MaterialIcon, ResilientImage } from '../components/BrandMark';
import { usePeerBridge } from '../context/PeerBridgeContext';

type ActivityTab = 'requests' | 'offers' | 'progress' | 'completed';

export function MyActivities() {
  const {
    requests,
    offers,
    activities,
    navigate,
    cancelRequest,
    markActivityComplete,
    acceptOffer,
    rejectOffer,
    openChatWithPeer,
    openChatWithOfferPeer,
    openChatByPeerName,
  } = usePeerBridge();

  const [activeTab, setActiveTab] = useState<ActivityTab>('requests');
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [expandedReviewIds, setExpandedReviewIds] = useState<Record<string, boolean>>({});

  const myRequests = requests.filter((r) => r.isOwnRequest);
  const myOutgoingOffers = offers.filter((o) => o.direction === 'outgoing');
  const inProgress = activities.filter((a) => a.status === 'In Progress');
  const completed = activities.filter((a) => a.status === 'Completed');

  const handleConfirmCancel = () => {
    if (cancelTargetId) {
      cancelRequest(cancelTargetId);
      setCancelTargetId(null);
      setStatusBanner('Your request has been cancelled and interested peers have been notified.');
    }
  };

  const handleCompleteTask = (id: string, title: string) => {
    markActivityComplete(id);
    setStatusBanner(`"${title}" marked as Completed! You can now leave a peer review.`);
  };

  const toggleReviewOffers = (requestId: string) => {
    setExpandedReviewIds((prev) => ({
      ...prev,
      [requestId]: !prev[requestId],
    }));
  };

  const handleAcceptOffer = (offerId: string, helperName: string, requestTitle: string) => {
    acceptOffer(offerId);
    setStatusBanner(
      `Accepted ${helperName}'s offer for "${requestTitle}"! Collaboration moved to In Progress.`
    );
  };

  const handleRejectOffer = (offerId: string, helperName: string, requestTitle: string) => {
    rejectOffer(offerId);
    setStatusBanner(`Declined ${helperName}'s offer for "${requestTitle}".`);
  };

  const tabs: Array<{ key: ActivityTab; label: string; count: number }> = [
    { key: 'requests', label: 'My Requests', count: myRequests.length },
    { key: 'offers', label: 'My Offers', count: myOutgoingOffers.length },
    { key: 'progress', label: 'In Progress', count: inProgress.length },
    { key: 'completed', label: 'Completed', count: completed.length },
  ];

  return (
    <AppShell mobileTitle="My Activities">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-md text-deep-navy">
              My Activities
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Manage your posted requests, offers sent to peers, and active collaborations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('post-request')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container self-start cursor-pointer whitespace-nowrap"
          >
            <MaterialIcon name="add" className="text-[18px]" />
            <span>New Request</span>
          </button>
        </div>

        {statusBanner && (
          <div className="bg-success-container text-on-success-container rounded-card p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <MaterialIcon name="check_circle" className="text-[20px] shrink-0" />
              <p className="font-label text-label-lg">{statusBanner}</p>
            </div>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              aria-label="Dismiss message"
              className="p-1 rounded-DEFAULT hover:bg-on-success-container/10 cursor-pointer"
            >
              <MaterialIcon name="close" className="text-[18px]" />
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="w-full">
          <div
            role="tablist"
            aria-label="Activity status tabs"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-DEFAULT bg-surface-container-low border border-outline-variant"
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 rounded-sm font-label text-label-lg transition-colors duration-state-change cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-deep-navy'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          {/* Panel: My Requests */}
          {activeTab === 'requests' && (
            <div role="tabpanel" className="mt-5 flex flex-col gap-4">
              {myRequests.map((req) => {
                const reqOffers = offers.filter((o) => o.requestId === req.id);
                const totalOffers = reqOffers.length;
                const isExpanded = Boolean(expandedReviewIds[req.id]);

                return (
                  <article
                    key={req.id}
                    className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col gap-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {totalOffers > 0 ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-primary-95 text-primary font-label text-label-md">
                              Open • {totalOffers} {totalOffers === 1 ? 'Offer' : 'Offers'}
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md">
                              Awaiting Offers
                            </span>
                          )}
                          <span className="font-label text-label-md text-on-surface-variant">
                            {req.deadlineLabel} •{' '}
                            {req.compensationType === 'paid' ? `₹${req.budgetInr}` : 'Voluntary'}
                          </span>
                        </div>
                        <h2 className="font-title text-title-md text-deep-navy">{req.title}</h2>
                        <p className="font-body text-body-md text-on-surface-variant">
                          {req.category} • {req.postedAgo}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {totalOffers > 0 ? (
                          <button
                            type="button"
                            onClick={() => toggleReviewOffers(req.id)}
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container cursor-pointer whitespace-nowrap"
                          >
                            <span>{isExpanded ? 'Hide Offers' : 'Review Offers'}</span>
                            <MaterialIcon
                              name={isExpanded ? 'expand_less' : 'expand_more'}
                              className="text-[18px]"
                            />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => navigate('request-detail', { requestId: req.id })}
                          className="px-4 py-2 rounded-DEFAULT border border-outline-variant text-deep-navy font-label text-label-md hover:bg-surface-container-low cursor-pointer whitespace-nowrap"
                        >
                          View Request
                        </button>
                        <button
                          type="button"
                          onClick={() => setCancelTargetId(req.id)}
                          className="px-3.5 py-2 rounded-DEFAULT border border-outline-variant text-error font-label text-label-md hover:bg-error-container/30 cursor-pointer whitespace-nowrap"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>

                    {/* Inline Review Offers Panel */}
                    {isExpanded && totalOffers > 0 && (
                      <div className="pt-4 border-t border-outline-variant flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-title text-title-md text-deep-navy">
                            Review Offers ({totalOffers})
                          </h3>
                          <button
                            type="button"
                            onClick={() => navigate('request-detail', { requestId: req.id })}
                            className="font-label text-label-md text-primary hover:underline cursor-pointer"
                          >
                            Open full request page →
                          </button>
                        </div>

                        {reqOffers.map((offer) => (
                          <div
                            key={offer.id}
                            className={`rounded-card border p-4 flex flex-col gap-3 ${
                              offer.status === 'Accepted'
                                ? 'border-success/40 bg-success-container/20'
                                : offer.status === 'Rejected'
                                ? 'border-outline-variant bg-surface-container-low/60 opacity-85'
                                : 'border-outline-variant bg-surface-container-low/40'
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <ResilientImage
                                  src={offer.helperAvatar}
                                  alt={offer.helperName}
                                  fallbackName={offer.helperName}
                                  className="w-10 h-10 rounded-full object-cover border border-outline-variant shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <p className="font-title text-title-md text-deep-navy">
                                      {offer.helperName}
                                    </p>
                                    {offer.helperRating && (
                                      <span className="font-label text-label-md text-on-surface-variant">
                                        • {offer.helperRating}
                                      </span>
                                    )}
                                  </div>
                                  <p className="font-label text-label-md text-on-surface-variant">
                                    {offer.helperMeta} • {offer.sentAgo}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`px-2.5 py-0.5 rounded-full font-label text-label-md whitespace-nowrap ${
                                  offer.status === 'Accepted'
                                    ? 'bg-success-container text-on-success-container'
                                    : offer.status === 'Rejected'
                                    ? 'bg-error-container text-on-error-container'
                                    : 'bg-tertiary-95 text-tertiary'
                                }`}
                              >
                                {offer.status}
                              </span>
                            </div>

                            <div className="rounded-DEFAULT bg-surface-container-lowest border border-outline-variant p-3.5">
                              <p className="font-label text-label-sm text-on-surface-variant uppercase tracking-wide mb-1">
                                Short Note from {offer.helperName.split(' ')[0]}
                              </p>
                              <p className="font-body text-body-md text-deep-navy whitespace-pre-wrap break-words">
                                {offer.note
                                  ? offer.note
                                  : 'No short note included with this offer.'}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2.5">
                              <button
                                type="button"
                                onClick={() => openChatWithOfferPeer(offer)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface-container-lowest text-deep-navy font-label text-label-md hover:bg-surface-container-low cursor-pointer whitespace-nowrap"
                              >
                                <MaterialIcon name="chat_bubble" className="text-[16px]" />
                                <span>Message</span>
                              </button>

                              {offer.status === 'Offer Pending' && (
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRejectOffer(offer.id, offer.helperName, req.title)
                                    }
                                    className="px-3.5 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface-container-lowest text-error font-label text-label-md hover:bg-error-container/30 cursor-pointer whitespace-nowrap"
                                  >
                                    Reject Offer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAcceptOffer(offer.id, offer.helperName, req.title)
                                    }
                                    className="px-3.5 py-1.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container cursor-pointer whitespace-nowrap"
                                  >
                                    Accept Offer
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}

              {myRequests.length === 0 && (
                <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-8 text-center flex flex-col items-center gap-3">
                  <p className="font-title text-title-md text-deep-navy">No active requests</p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Need academic or project help from BCET peers? Post a request to get started.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('post-request')}
                    className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md cursor-pointer"
                  >
                    Post a Request
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Panel: My Offers */}
          {activeTab === 'offers' && (
            <div role="tabpanel" className="mt-5 flex flex-col gap-4">
              {myOutgoingOffers.map((offer) => {
                const targetRequest = requests.find((r) => r.id === offer.requestId);
                return (
                  <article
                    key={offer.id}
                    className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col gap-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex flex-col gap-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                              offer.status === 'Accepted'
                                ? 'bg-success-container text-on-success-container'
                                : offer.status === 'Rejected'
                                ? 'bg-error-container text-on-error-container'
                                : 'bg-tertiary-95 text-tertiary'
                            }`}
                          >
                            {offer.status}
                          </span>
                          <span className="font-label text-label-md text-on-surface-variant">
                            For {offer.requesterName} • {offer.compensationLabel}
                          </span>
                        </div>
                        <h2 className="font-title text-title-md text-deep-navy">
                          {offer.requestTitle}
                        </h2>
                        <p className="font-body text-body-md text-on-surface-variant">
                          {offer.sentAgo} • {offer.requesterMeta}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            navigate('request-detail', { requestId: offer.requestId })
                          }
                          className="px-4 py-2 rounded-DEFAULT border border-outline-variant text-deep-navy font-label text-label-md hover:bg-surface-container-low cursor-pointer whitespace-nowrap"
                        >
                          View Request
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            targetRequest ? openChatWithPeer(targetRequest) : navigate('messages')
                          }
                          className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container cursor-pointer whitespace-nowrap"
                        >
                          Open Chat
                        </button>
                      </div>
                    </div>

                    <div className="rounded-DEFAULT bg-surface-container-low border border-outline-variant p-3.5">
                      <p className="font-label text-label-sm text-on-surface-variant uppercase tracking-wide mb-1">
                        Your Short Note
                      </p>
                      <p className="font-body text-body-md text-deep-navy whitespace-pre-wrap break-words">
                        {offer.note ? offer.note : 'No short note included with this offer.'}
                      </p>
                    </div>
                  </article>
                );
              })}

              {myOutgoingOffers.length === 0 && (
                <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-8 text-center flex flex-col items-center gap-3">
                  <p className="font-title text-title-md text-deep-navy">No offers sent yet</p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Explore open campus requests and apply to help BCET peers.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('explore')}
                    className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md cursor-pointer"
                  >
                    Explore Requests
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Panel: In Progress */}
          {activeTab === 'progress' && (
            <div role="tabpanel" className="mt-5 flex flex-col gap-4">
              {inProgress.map((act) => (
                <article
                  key={act.id}
                  className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-95 text-primary font-label text-label-md">
                        In Progress
                      </span>
                      <span className="font-label text-label-md text-on-surface-variant">
                        With {act.peerName} • {act.compensationLabel}
                      </span>
                    </div>
                    <h2 className="font-title text-title-md text-deep-navy">{act.title}</h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {act.scheduleOrDate}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        openChatByPeerName(act.peerName, act.peerMeta, undefined, act.title)
                      }
                      className="px-4 py-2 rounded-DEFAULT border border-outline-variant text-deep-navy font-label text-label-md hover:bg-surface-container-low cursor-pointer"
                    >
                      Message Peer
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompleteTask(act.id, act.title)}
                      className="px-4 py-2 rounded-DEFAULT bg-success text-on-success font-label text-label-md hover:opacity-95 cursor-pointer"
                    >
                      Mark Complete
                    </button>
                  </div>
                </article>
              ))}

              {inProgress.length === 0 && (
                <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-8 text-center">
                  <p className="font-title text-title-md text-deep-navy">
                    No collaborations in progress
                  </p>
                  <p className="font-body text-body-md text-on-surface-variant mt-1">
                    Accepted peer offers and active tasks will appear here.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Panel: Completed */}
          {activeTab === 'completed' && (
            <div role="tabpanel" className="mt-5 flex flex-col gap-4">
              {completed.map((act) => (
                <article
                  key={act.id}
                  className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                        Completed
                      </span>
                      <span className="font-label text-label-md text-on-surface-variant">
                        Helped {act.peerName} • {act.compensationLabel}
                      </span>
                    </div>
                    <h2 className="font-title text-title-md text-deep-navy">{act.title}</h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {act.scheduleOrDate} • {act.ratingLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('trust-safety')}
                    className="px-4 py-2 rounded-DEFAULT border border-outline-variant text-primary font-label text-label-md hover:bg-primary-95 cursor-pointer self-start sm:self-auto"
                  >
                    View Review
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cancel Confirmation Modal */}
      {cancelTargetId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-title"
          className="fixed inset-0 z-50 bg-deep-navy/50 flex items-center justify-center p-4"
        >
          <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 max-w-sm w-full shadow-lg flex flex-col gap-4">
            <h2 id="cancel-title" className="font-headline text-title-lg text-deep-navy">
              Cancel this request?
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Peers who already sent offers will be notified that the request is closed.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setCancelTargetId(null)}
                className="px-4 py-2 rounded-DEFAULT border border-outline-variant font-label text-label-lg text-deep-navy cursor-pointer"
              >
                Keep Request
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-DEFAULT bg-error text-on-error font-label text-label-lg cursor-pointer"
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
