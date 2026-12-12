import React, { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { MaterialIcon, ResilientImage } from '../components/BrandMark';
import { usePeerBridge } from '../context/PeerBridgeContext';
import { AttachmentItem } from '../types';

export function RequestDetail() {
  const {
    requests,
    offers,
    selectedRequestId,
    navigate,
    applyToHelp,
    acceptOffer,
    rejectOffer,
    openChatWithPeer,
    openChatWithOfferPeer,
  } = usePeerBridge();

  const request = requests.find((r) => r.id === selectedRequestId) || requests[0];
  const requestOffers = offers.filter((o) => o.requestId === request.id);
  const myOutgoingOffer = requestOffers.find((o) => o.direction === 'outgoing');
  const pendingOffersCount = requestOffers.filter((o) => o.status === 'Offer Pending').length;

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [offerNote, setOfferNote] = useState('');
  const [submittedNote, setSubmittedNote] = useState('');
  const [applySuccess, setApplySuccess] = useState(false);
  const [offerActionBanner, setOfferActionBanner] = useState<string | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<AttachmentItem | null>(null);

  const handleOpenApplyModal = () => {
    setOfferNote(myOutgoingOffer?.note ?? '');
    setApplyModalOpen(true);
  };

  const handleConfirmOffer = () => {
    const cleanNote = offerNote.trim();
    applyToHelp(request.id, cleanNote);
    setSubmittedNote(cleanNote);
    setApplyModalOpen(false);
    setApplySuccess(true);
    setOfferNote('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAcceptOffer = (offerId: string, helperName: string) => {
    acceptOffer(offerId);
    setOfferActionBanner(
      `Offer from ${helperName} accepted! Added to In Progress in My Activities.`
    );
  };

  const handleRejectOffer = (offerId: string, helperName: string) => {
    rejectOffer(offerId);
    setOfferActionBanner(`Offer from ${helperName} has been declined.`);
  };

  const scrollToReviewOffers = () => {
    const el = document.getElementById('review-offers-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <AppShell
      mobileTitle="Request Detail"
      mobileBackTo={{ route: 'explore', label: 'Request Detail' }}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-label text-label-md text-on-surface-variant min-w-0">
            <button
              type="button"
              onClick={() => navigate('explore')}
              className="hover:text-primary cursor-pointer whitespace-nowrap"
            >
              Explore Requests
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-deep-navy truncate">{request.title}</span>
          </nav>
          <button
            type="button"
            onClick={() => navigate('trust-safety')}
            className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-variant hover:text-error cursor-pointer whitespace-nowrap shrink-0"
          >
            <MaterialIcon name="flag" className="text-[16px]" />
            <span>Report Request</span>
          </button>
        </div>

        {/* Apply Success Banner */}
        {applySuccess && (
          <div className="bg-success-container text-on-success-container rounded-card p-5 flex items-start gap-3">
            <MaterialIcon name="check_circle" className="text-[24px] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <div>
                <h2 className="font-title text-title-md">Offer sent to {request.requesterName}!</h2>
                <p className="font-body text-body-md mt-0.5">
                  {request.requesterName.split(' ')[0]} will review your offer and message you
                  shortly. Track this under My Offers.
                </p>
              </div>
              {submittedNote && (
                <div className="rounded-DEFAULT bg-surface-container-lowest/80 border border-on-success-container/15 px-3.5 py-2.5">
                  <p className="font-label text-label-sm uppercase tracking-wide opacity-80 mb-0.5">
                    Your Short Note
                  </p>
                  <p className="font-body text-body-md whitespace-pre-wrap break-words">
                    {submittedNote}
                  </p>
                </div>
              )}
              <div>
                <button
                  type="button"
                  onClick={() => navigate('activities')}
                  className="inline-flex items-center gap-1.5 font-label text-label-md underline hover:opacity-80 cursor-pointer"
                >
                  <span>View in My Activities</span>
                  <MaterialIcon name="arrow_forward" className="text-[15px]" />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Details */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <section className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 sm:p-8 shadow-sm flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-primary-95 text-primary font-label text-label-md">
                    {request.category}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-md">
                    {request.deadlineLabel}
                  </span>
                </div>
                <span className="font-label text-label-md text-on-surface-variant">
                  {request.postedAgo}
                </span>
              </div>

              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-md text-deep-navy">
                {request.title}
              </h1>

              <div className="flex flex-col gap-3 font-body text-body-lg text-on-surface-variant">
                {request.fullDescription.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              {/* Attachments */}
              {request.attachments.length > 0 && (
                <div className="pt-4 border-t border-outline-variant flex flex-col gap-3">
                  <h2 className="font-title text-title-md text-deep-navy">
                    Attachments ({request.attachments.length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {request.attachments.map((att) => (
                      <button
                        key={att.name}
                        type="button"
                        onClick={() => setPreviewAttachment(att)}
                        className="text-left flex items-center justify-between gap-3 p-3.5 rounded-DEFAULT border border-outline-variant bg-surface-container-low hover:border-primary-container transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MaterialIcon
                            name={att.type === 'pdf' ? 'picture_as_pdf' : 'description'}
                            className={`text-[22px] shrink-0 ${
                              att.type === 'pdf' ? 'text-tertiary' : 'text-primary'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="font-label text-label-lg text-deep-navy truncate">
                              {att.name}
                            </p>
                            <p className="font-label text-label-md text-on-surface-variant">
                              {att.size}
                            </p>
                          </div>
                        </div>
                        <MaterialIcon
                          name="visibility"
                          className="text-[20px] text-on-surface-variant shrink-0"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Review Offers Section (for request owner) */}
            {request.isOwnRequest && (
              <section
                id="review-offers-section"
                className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 sm:p-8 shadow-sm flex flex-col gap-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-title-lg text-deep-navy">
                      Review Offers ({requestOffers.length})
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                      Read each peer&apos;s short note before accepting or rejecting their offer.
                    </p>
                  </div>
                  {pendingOffersCount > 0 && (
                    <span className="px-3 py-1 rounded-full bg-primary-95 text-primary font-label text-label-md self-start sm:self-auto whitespace-nowrap">
                      {pendingOffersCount} awaiting decision
                    </span>
                  )}
                </div>

                {offerActionBanner && (
                  <div className="bg-success-container text-on-success-container rounded-DEFAULT p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <MaterialIcon name="check_circle" className="text-[20px] shrink-0" />
                      <p className="font-label text-label-lg">{offerActionBanner}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('activities')}
                      className="font-label text-label-md underline cursor-pointer whitespace-nowrap"
                    >
                      Open My Activities
                    </button>
                  </div>
                )}

                {requestOffers.length === 0 ? (
                  <div className="rounded-DEFAULT border border-outline-variant bg-surface-container-low p-6 text-center">
                    <p className="font-title text-title-md text-deep-navy">No offers received yet</p>
                    <p className="font-body text-body-md text-on-surface-variant mt-1">
                      When BCET peers apply to help with this request, their profiles and short
                      notes will appear here for review.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {requestOffers.map((offer) => (
                      <article
                        key={offer.id}
                        className={`rounded-card border p-5 flex flex-col gap-4 transition-colors ${
                          offer.status === 'Accepted'
                            ? 'border-success/40 bg-success-container/20'
                            : offer.status === 'Rejected'
                            ? 'border-outline-variant bg-surface-container-low/60 opacity-85'
                            : 'border-outline-variant bg-surface-container-lowest'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <ResilientImage
                              src={offer.helperAvatar}
                              alt={offer.helperName}
                              fallbackName={offer.helperName}
                              className="w-11 h-11 rounded-full object-cover border border-outline-variant shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-title text-title-md text-deep-navy">
                                  {offer.helperName}
                                </p>
                                <MaterialIcon
                                  name="verified"
                                  className="text-[16px] text-primary"
                                  ariaHidden={false}
                                  ariaLabel="Verified BCET Student"
                                />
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

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-md text-deep-navy">
                              {offer.compensationLabel}
                            </span>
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
                        </div>

                        <div className="rounded-DEFAULT bg-surface-container-low border border-outline-variant p-4">
                          <p className="font-label text-label-sm text-on-surface-variant uppercase tracking-wide mb-1">
                            Short Note from {offer.helperName.split(' ')[0]}
                          </p>
                          <p className="font-body text-body-md text-deep-navy whitespace-pre-wrap break-words">
                            {offer.note ? offer.note : 'No short note included with this offer.'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => openChatWithOfferPeer(offer)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-DEFAULT border border-outline-variant text-deep-navy font-label text-label-md hover:bg-surface-container-low cursor-pointer whitespace-nowrap"
                          >
                            <MaterialIcon name="chat_bubble" className="text-[16px]" />
                            <span>Message {offer.helperName.split(' ')[0]}</span>
                          </button>

                          {offer.status === 'Offer Pending' && (
                            <div className="flex flex-wrap items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => handleRejectOffer(offer.id, offer.helperName)}
                                className="px-4 py-2 rounded-DEFAULT border border-outline-variant text-error font-label text-label-md hover:bg-error-container/30 cursor-pointer whitespace-nowrap"
                              >
                                Reject Offer
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAcceptOffer(offer.id, offer.helperName)}
                                className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container cursor-pointer whitespace-nowrap"
                              >
                                Accept Offer
                              </button>
                            </div>
                          )}

                          {offer.status === 'Accepted' && (
                            <button
                              type="button"
                              onClick={() => navigate('activities')}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-DEFAULT bg-success text-on-success font-label text-label-md hover:opacity-95 cursor-pointer whitespace-nowrap"
                            >
                              <MaterialIcon name="task_alt" className="text-[16px]" />
                              <span>Track in Activities</span>
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Submitted Offer Summary (when current user applied to a peer's request) */}
            {!request.isOwnRequest && myOutgoingOffer && (
              <section className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-title text-title-md text-deep-navy">Your Submitted Offer</h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                      myOutgoingOffer.status === 'Accepted'
                        ? 'bg-success-container text-on-success-container'
                        : myOutgoingOffer.status === 'Rejected'
                        ? 'bg-error-container text-on-error-container'
                        : 'bg-tertiary-95 text-tertiary'
                    }`}
                  >
                    {myOutgoingOffer.status}
                  </span>
                </div>
                <p className="font-label text-label-md text-on-surface-variant">
                  {myOutgoingOffer.sentAgo} • {myOutgoingOffer.compensationLabel}
                </p>
                <div className="rounded-DEFAULT bg-surface-container-low border border-outline-variant p-4">
                  <p className="font-label text-label-sm text-on-surface-variant uppercase tracking-wide mb-1">
                    Your Short Note
                  </p>
                  <p className="font-body text-body-md text-deep-navy whitespace-pre-wrap break-words">
                    {myOutgoingOffer.note
                      ? myOutgoingOffer.note
                      : 'No short note included with this offer.'}
                  </p>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => navigate('activities')}
                    className="font-label text-label-md text-primary hover:underline cursor-pointer"
                  >
                    Manage in My Activities →
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar: Budget, Actions & Requester Profile */}
          <aside className="lg:col-span-4 flex flex-col gap-5">
            <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
              <div className="flex items-baseline justify-between">
                <span className="font-label text-label-lg text-on-surface-variant">
                  {request.compensationType === 'paid' ? 'Agreed Budget' : 'Compensation'}
                </span>
                {request.compensationType === 'paid' ? (
                  <span className="font-headline text-headline-md text-deep-navy font-mono tabular-nums">
                    ₹{request.budgetInr}
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-lg">
                    Voluntary
                  </span>
                )}
              </div>
              <p className="font-label text-label-md text-on-surface-variant">
                {request.compensationType === 'paid'
                  ? 'Paid directly between peers after task completion.'
                  : 'Voluntary campus peer support — builds your verified rating.'}
              </p>

              {request.isOwnRequest ? (
                <>
                  <button
                    type="button"
                    onClick={scrollToReviewOffers}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-DEFAULT bg-primary text-on-primary shadow-sm hover:bg-primary-container transition-colors duration-state-change cursor-pointer whitespace-nowrap"
                  >
                    <MaterialIcon name="rate_review" className="text-[20px]" />
                    <span className="font-label text-label-lg">
                      Review Offers ({requestOffers.length})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('activities')}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-DEFAULT bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-95 transition-colors duration-state-change cursor-pointer whitespace-nowrap"
                  >
                    <MaterialIcon name="checklist" className="text-[20px]" />
                    <span className="font-label text-label-lg">Manage in My Activities</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleOpenApplyModal}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-DEFAULT bg-primary text-on-primary shadow-sm hover:bg-primary-container transition-colors duration-state-change cursor-pointer whitespace-nowrap"
                  >
                    <MaterialIcon name="handshake" className="text-[20px]" />
                    <span className="font-label text-label-lg">
                      {myOutgoingOffer ? 'Update Your Offer' : 'Apply to Help'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openChatWithPeer(request)}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-DEFAULT bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-95 transition-colors duration-state-change cursor-pointer whitespace-nowrap"
                  >
                    <MaterialIcon name="chat_bubble" className="text-[20px]" />
                    <span className="font-label text-label-lg">Send Message</span>
                  </button>
                </>
              )}
            </div>

            {/* Requester Mini Profile */}
            <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
              <h2 className="font-title text-title-md text-deep-navy">Requested By</h2>
              <div className="flex items-center gap-3">
                <ResilientImage
                  src={request.requesterAvatar}
                  alt={request.requesterName}
                  fallbackName={request.requesterName}
                  className="w-12 h-12 rounded-full object-cover border border-outline-variant shrink-0"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="font-title text-title-md text-deep-navy">
                      {request.requesterName}
                    </p>
                    <MaterialIcon
                      name="verified"
                      className="text-[16px] text-primary"
                      ariaHidden={false}
                      ariaLabel="Verified BCET Student"
                    />
                  </div>
                  <p className="font-label text-label-md text-on-surface-variant">
                    {request.requesterDept} • {request.requesterSem}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-outline-variant">
                <div>
                  <p className="font-label text-label-md text-on-surface-variant">Rating</p>
                  <p className="font-title text-title-md text-deep-navy tabular-nums">
                    {request.requesterRating} ★ ({request.requesterReviewCount})
                  </p>
                </div>
                <div>
                  <p className="font-label text-label-md text-on-surface-variant">Member Since</p>
                  <p className="font-title text-title-md text-deep-navy">
                    {request.requesterMemberSince}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('profile')}
                className="text-left font-label text-label-lg text-primary hover:underline cursor-pointer"
              >
                View full profile
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Confirmation Modal */}
      {applyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
          className="fixed inset-0 z-50 bg-deep-navy/50 flex items-center justify-center p-4"
        >
          <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 max-w-md w-full shadow-lg flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="apply-modal-title" className="font-headline text-title-lg text-deep-navy">
                Confirm Offer to Help
              </h2>
              <button
                type="button"
                onClick={() => setApplyModalOpen(false)}
                aria-label="Close dialog"
                className="p-1.5 rounded-DEFAULT text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <MaterialIcon name="close" className="text-[20px]" />
              </button>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              You are applying to help{' '}
              <strong className="text-deep-navy">{request.requesterName}</strong> with{' '}
              <em>{request.title}</em>{' '}
              {request.compensationType === 'paid' ? (
                <>
                  for <strong className="text-deep-navy">₹{request.budgetInr}</strong>.
                </>
              ) : (
                <>as a <strong className="text-deep-navy">Voluntary</strong> peer helper.</>
              )}
            </p>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-deep-navy">
                Short Note (Optional)
              </span>
              <textarea
                rows={4}
                value={offerNote}
                onChange={(e) => setOfferNote(e.target.value)}
                placeholder="Hi! I've helped classmates with this topic before. Free after 4 PM today!"
                className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
              />
            </label>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setApplyModalOpen(false)}
                className="px-4 py-2 rounded-DEFAULT border border-outline-variant font-label text-label-lg text-deep-navy cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmOffer}
                className="px-5 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container cursor-pointer"
              >
                Confirm Offer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attachment Preview Modal */}
      {previewAttachment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="att-preview-title"
          className="fixed inset-0 z-50 bg-deep-navy/50 flex items-center justify-center p-4"
        >
          <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 max-w-md w-full shadow-lg flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="att-preview-title" className="font-headline text-title-lg text-deep-navy truncate">
                {previewAttachment.name}
              </h2>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-DEFAULT text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <MaterialIcon name="close" className="text-[20px]" />
              </button>
            </div>
            <div className="rounded-DEFAULT bg-surface-container-low border border-outline-variant p-4 font-mono text-mono-md text-on-surface-variant">
              <p className="text-deep-navy font-semibold mb-1">
                Verified BCET Campus Attachment ({previewAttachment.size})
              </p>
              <p>
                {previewAttachment.type === 'text'
                  ? '[Error Log Excerpt] Access-Control-Allow-Origin header missing on /api/v1/attendance OPTIONS preflight response.'
                  : 'Reference document attached by requester for peer review and collaboration.'}
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
