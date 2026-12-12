import React, { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { MaterialIcon } from '../components/BrandMark';
import { usePeerBridge } from '../context/PeerBridgeContext';
import { RequestCategory } from '../types';

const CATEGORY_OPTIONS: RequestCategory[] = [
  'Academic Help',
  'Notes Sharing',
  'Project Guidance',
  'Design & Presentation',
  'Coding & Technical Help',
  'Campus Assistance',
  'Other',
];

export function PostRequest() {
  const { navigate, postRequest } = usePeerBridge();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RequestCategory>('Coding & Technical Help');
  const [deadline, setDeadline] = useState('2026-12-16');
  const [description, setDescription] = useState('');
  const [compType, setCompType] = useState<'free' | 'paid'>('paid');
  const [budget, setBudget] = useState<number>(250);
  const [fileName, setFileName] = useState<string>('');
  const [submittedRequestId, setSubmittedRequestId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = postRequest({
      title,
      category,
      deadline,
      description,
      compensationType: compType,
      budgetInr: compType === 'paid' ? budget : undefined,
      attachmentName: fileName || undefined,
    });
    setSubmittedRequestId(created.id);
    setTitle('');
    setDescription('');
    setFileName('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AppShell mobileTitle="Post a Request">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
        <div>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-md text-deep-navy">
            Post a Help Request
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Describe what you need so verified BCET peers can offer their help.
          </p>
        </div>

        {/* Success Banner */}
        {submittedRequestId && (
          <div className="bg-success-container text-on-success-container rounded-card p-5 flex items-start gap-3">
            <MaterialIcon name="check_circle" className="text-[24px] shrink-0" />
            <div className="flex-1">
              <h2 className="font-title text-title-md">Your request is live on BCET PeerBridge!</h2>
              <p className="font-body text-body-md mt-0.5">
                Peers in your department will be notified. You can track incoming offers in My
                Activities.
              </p>
              <div className="flex flex-wrap gap-3 mt-3">
                <button
                  type="button"
                  onClick={() => navigate('activities')}
                  className="px-4 py-2 rounded-DEFAULT bg-success text-on-success font-label text-label-md cursor-pointer"
                >
                  View in My Activities
                </button>
                <button
                  type="button"
                  onClick={() => navigate('explore')}
                  className="px-4 py-2 rounded-DEFAULT bg-surface-container-lowest text-deep-navy font-label text-label-md cursor-pointer"
                >
                  Explore Requests
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Request Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 sm:p-8 shadow-sm flex flex-col gap-5"
        >
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-deep-navy">Request Title</span>
            <input
              type="text"
              required
              minLength={6}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Need help debugging React Router & Firebase Auth"
              className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
            />
            <span className="font-label text-label-md text-on-surface-variant">
              Keep it clear and specific so peers know if they can help.
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-deep-navy">Category</span>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value as RequestCategory)}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-deep-navy">Deadline</span>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-deep-navy">Description</span>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share context, subject/semester, preferred mode (BCET Central Library or online), and expected outcome..."
              className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
            />
          </label>

          {/* Free or Paid Choice */}
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-lg text-deep-navy">Compensation Type</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-center gap-3 p-3.5 rounded-DEFAULT border cursor-pointer transition-colors ${
                  compType === 'free'
                    ? 'border-primary bg-primary-95'
                    : 'border-outline-variant bg-surface-container-low'
                }`}
              >
                <input
                  type="radio"
                  name="comp-type"
                  value="free"
                  checked={compType === 'free'}
                  onChange={() => setCompType('free')}
                  className="text-primary focus:ring-primary"
                />
                <div>
                  <p className="font-label text-label-lg text-deep-navy">Voluntary / Free</p>
                  <p className="font-label text-label-md text-on-surface-variant">
                    Peer goodwill &amp; community help
                  </p>
                </div>
              </label>

              <label
                className={`flex items-center gap-3 p-3.5 rounded-DEFAULT border cursor-pointer transition-colors ${
                  compType === 'paid'
                    ? 'border-primary bg-primary-95'
                    : 'border-outline-variant bg-surface-container-low'
                }`}
              >
                <input
                  type="radio"
                  name="comp-type"
                  value="paid"
                  checked={compType === 'paid'}
                  onChange={() => setCompType('paid')}
                  className="text-primary focus:ring-primary"
                />
                <div>
                  <p className="font-label text-label-lg text-deep-navy">Paid Budget</p>
                  <p className="font-label text-label-md text-on-surface-variant">
                    Agreed student-friendly fee (₹)
                  </p>
                </div>
              </label>
            </div>
          </div>

          {compType === 'paid' && (
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-deep-navy">Budget (INR ₹)</span>
              <div className="relative flex items-center max-w-xs">
                <span className="font-mono text-mono-md text-on-surface-variant absolute left-3.5">
                  ₹
                </span>
                <input
                  type="number"
                  min={50}
                  max={5000}
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value) || 50)}
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest pl-8 pr-3.5 py-2.5 font-mono text-mono-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
                />
              </div>
            </label>
          )}

          {/* Optional Reference File Upload */}
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-deep-navy">
              Reference Files <span className="text-on-surface-variant font-body">(Optional)</span>
            </span>
            <label className="border-2 border-dashed border-outline-variant rounded-card p-6 text-center hover:border-primary-container hover:bg-primary-95/40 transition-colors duration-state-change cursor-pointer flex flex-col items-center gap-2">
              <MaterialIcon name="cloud_upload" className="text-[28px] text-primary" />
              <span className="font-label text-label-lg text-deep-navy">
                Click to attach PDF, screenshots, or syllabus notes
              </span>
              <span className="font-label text-label-md text-on-surface-variant">
                Max 10 MB per file (PDF, PNG, JPG, ZIP)
              </span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
              />
              {fileName && (
                <span className="font-mono text-mono-md text-primary mt-1">{fileName}</span>
              )}
            </label>
          </div>

          <div className="pt-4 border-t border-outline-variant flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-5 py-2.5 rounded-DEFAULT border border-outline-variant font-label text-label-lg text-deep-navy hover:bg-surface-container-low cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-DEFAULT bg-primary text-on-primary shadow-sm hover:bg-primary-container transition-colors duration-state-change cursor-pointer"
            >
              <MaterialIcon name="send" className="text-[18px]" />
              <span className="font-label text-label-lg">Publish Request</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
