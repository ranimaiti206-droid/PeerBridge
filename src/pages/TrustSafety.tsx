import React, { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { MaterialIcon } from '../components/BrandMark';
import { usePeerBridge } from '../context/PeerBridgeContext';

export function TrustSafety() {
  const { submitReview, submitSafetyReport, blockPeer } = usePeerBridge();

  const [reviewTask, setReviewTask] = useState('DBMS Normalization & ER Diagram (Ananya Sen)');
  const [reviewRating, setReviewRating] = useState('5 ★ — Excellent & Helpful');
  const [reviewFeedback, setReviewFeedback] = useState('');

  const [reportReason, setReportReason] = useState('Academic integrity violation');
  const [reportDetails, setReportDetails] = useState('');

  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitReview(reviewTask, reviewRating, reviewFeedback);
    setReviewFeedback('');
    setSuccessMsg('Your peer review has been published!');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitSafetyReport(reportReason, reportDetails);
    setReportDetails('');
    setSuccessMsg('Report received. Campus moderators will review within 24 hours.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmBlock = () => {
    blockPeer('Reported Peer');
    setBlockModalOpen(false);
    setSuccessMsg('Peer has been blocked.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AppShell mobileTitle="Trust & Safety">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-8">
        <div>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-md text-deep-navy">
            Campus Trust &amp; Safety
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Community guidelines, peer reviews, and safety controls for BCET Durgapur.
          </p>
        </div>

        {/* Community Guidelines */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col gap-2">
            <MaterialIcon name="school" className="text-[24px] text-primary" />
            <h2 className="font-title text-title-md text-deep-navy">Academic Integrity</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Use PeerBridge for tutoring, notes, and project guidance — never for exam malpractice
              or plagiarism.
            </p>
          </div>

          <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col gap-2">
            <MaterialIcon name="handshake" className="text-[24px] text-tertiary" />
            <h2 className="font-title text-title-md text-deep-navy">Clear Agreements</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Confirm whether a task is Voluntary or Paid, plus its deadline, in chat before
              starting work.
            </p>
          </div>

          <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col gap-2">
            <MaterialIcon name="shield" className="text-[24px] text-success" />
            <h2 className="font-title text-title-md text-deep-navy">Respectful Campus Conduct</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Every student is verified via BCET email. Harassment, spam, or no-shows result in
              account suspension.
            </p>
          </div>
        </section>

        {/* Success Banner */}
        {successMsg && (
          <div className="bg-success-container text-on-success-container rounded-card p-4 flex items-center gap-3">
            <MaterialIcon name="check_circle" className="text-[20px] shrink-0" />
            <p className="font-label text-label-lg">{successMsg}</p>
          </div>
        )}

        {/* Two Column: Review Form & Report / Block Form */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Leave a Peer Review */}
          <form
            onSubmit={handleReviewSubmit}
            className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-4"
          >
            <h2 className="font-headline text-title-lg text-deep-navy">Leave a Peer Review</h2>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-deep-navy">Completed Task</span>
              <select
                value={reviewTask}
                onChange={(e) => setReviewTask(e.target.value)}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option>DBMS Normalization &amp; ER Diagram (Ananya Sen)</option>
                <option>Git Branching &amp; Merge Conflict (Rohan Das)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-deep-navy">Rating</span>
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(e.target.value)}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option>5 ★ — Excellent &amp; Helpful</option>
                <option>4 ★ — Good Collaboration</option>
                <option>3 ★ — Okay</option>
                <option>2 ★ — Needs Improvement</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-deep-navy">Feedback</span>
              <textarea
                rows={3}
                required
                value={reviewFeedback}
                onChange={(e) => setReviewFeedback(e.target.value)}
                placeholder="Share how your peer helped you..."
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container self-start cursor-pointer"
            >
              Submit Review
            </button>
          </form>

          {/* Report or Block a Peer */}
          <div className="flex flex-col gap-6">
            <form
              onSubmit={handleReportSubmit}
              className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-4"
            >
              <h2 className="font-headline text-title-lg text-deep-navy">
                Report an Issue or Peer
              </h2>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-deep-navy">Reason</span>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option>Academic integrity violation</option>
                  <option>Spam or misleading request</option>
                  <option>Harassment or disrespectful behavior</option>
                  <option>Payment or agreement dispute</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-deep-navy">Details</span>
                <textarea
                  rows={3}
                  required
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe what happened..."
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-DEFAULT bg-error text-on-error font-label text-label-lg cursor-pointer"
                >
                  Submit Report
                </button>
                <button
                  type="button"
                  onClick={() => setBlockModalOpen(true)}
                  className="px-4 py-2.5 rounded-DEFAULT border border-outline-variant text-deep-navy font-label text-label-lg hover:bg-surface-container-low cursor-pointer"
                >
                  Block a Peer
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Block Confirmation Modal */}
      {blockModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="block-title"
          className="fixed inset-0 z-50 bg-deep-navy/50 flex items-center justify-center p-4"
        >
          <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 max-w-sm w-full shadow-lg flex flex-col gap-4">
            <h2 id="block-title" className="font-headline text-title-lg text-deep-navy">
              Block Student?
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Blocked students cannot send you messages or apply to your requests. You can unblock
              them anytime.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setBlockModalOpen(false)}
                className="px-4 py-2 rounded-DEFAULT border border-outline-variant font-label text-label-lg text-deep-navy cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBlock}
                className="px-4 py-2 rounded-DEFAULT bg-error text-on-error font-label text-label-lg cursor-pointer"
              >
                Block Peer
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
