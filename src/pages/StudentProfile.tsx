import React, { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { MaterialIcon, ResilientImage } from '../components/BrandMark';
import { usePeerBridge } from '../context/PeerBridgeContext';

export function StudentProfile() {
  const {
    user,
    reviews,
    navigate,
    updateUserProfile,
    firebaseUser,
    authBusy,
    authError,
    authErrorDetail,
    signInWithGoogle,
    signInWithGoogleRedirect,
    signOutFirebase,
  } = usePeerBridge();
  const [editingSkills, setEditingSkills] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [newInterest, setNewInterest] = useState('');

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSkill.trim();
    if (!clean || user.skills.includes(clean)) return;
    updateUserProfile({ skills: [...user.skills, clean] });
    setNewSkill('');
  };

  const handleAddInterest = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newInterest.trim();
    if (!clean || user.interests.includes(clean)) return;
    updateUserProfile({ interests: [...user.interests, clean] });
    setNewInterest('');
  };

  return (
    <AppShell mobileTitle="Student Profile">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
        {/* Profile Hero Card */}
        <section className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <ResilientImage
              src={user.avatar}
              alt={user.name}
              fallbackName={user.name}
              className="w-20 h-20 rounded-full object-cover border-2 border-primary-90 shrink-0"
            />
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-headline text-headline-lg-mobile lg:text-headline-md text-deep-navy">
                  {user.name}
                </h1>
                <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                  <MaterialIcon name="verified" className="text-[14px]" />
                  Verified BCET Student
                </span>
              </div>
              <p className="font-body text-body-lg text-on-surface-variant">
                {user.department.replace(/\s*\([^)]*\)/, '')} • {user.semester}
              </p>
              <p className="font-mono text-mono-md text-on-surface-variant">
                Roll No: {user.rollNumber} • Durgapur Campus
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {firebaseUser ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-DEFAULT bg-primary-95 text-primary font-label text-label-md">
                      <MaterialIcon name="cloud_done" className="text-[15px]" />
                      <span>Cloud Synced ({firebaseUser.email})</span>
                    </span>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void signOutFirebase()}
                      className="px-2.5 py-1 rounded-DEFAULT border border-outline-variant bg-surface-container-low text-deep-navy font-label text-label-md hover:bg-surface-container-high transition-colors cursor-pointer disabled:opacity-60"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void signInWithGoogle()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <MaterialIcon name="login" className="text-[16px]" />
                      <span>{authBusy ? 'Connecting...' : 'Sync Profile with Google'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void signInWithGoogleRedirect()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface-container-low text-deep-navy font-label text-label-md hover:bg-surface-container-high transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <span>Redirect Sign-In</span>
                    </button>
                  </>
                )}
              </div>
              {authError && (
                <div
                  role="alert"
                  className="mt-1 p-2.5 rounded-DEFAULT bg-error-container/60 border border-error/30 text-deep-navy font-body text-body-md flex flex-col gap-1.5"
                >
                  <span>
                    {authErrorDetail?.code ? `(${authErrorDetail.code}) ` : ''}
                    {authError}
                  </span>
                  {authErrorDetail?.inIframe && typeof window !== 'undefined' && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline self-start"
                    >
                      <MaterialIcon name="open_in_new" className="text-[14px]" />
                      <span>Open in New Tab</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-6 pt-4 md:pt-0 border-t md:border-t-0 border-outline-variant">
            <div className="text-center">
              <p className="font-headline text-headline-md text-deep-navy tabular-nums">
                {user.completedHelp}
              </p>
              <p className="font-label text-label-md text-on-surface-variant">Completed Help</p>
            </div>
            <div className="text-center">
              <p className="font-headline text-headline-md text-primary tabular-nums">
                {user.rating.toFixed(1)} ★
              </p>
              <p className="font-label text-label-md text-on-surface-variant">
                {user.reviewCount} Reviews
              </p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Skills & Interests */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            <section className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg text-deep-navy">Skills</h2>
                <button
                  type="button"
                  onClick={() => setEditingSkills((v) => !v)}
                  className="font-label text-label-md text-primary hover:underline cursor-pointer"
                >
                  {editingSkills ? 'Done' : 'Edit'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {user.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary-95 text-primary font-label text-label-md"
                  >
                    <span>{skill}</span>
                    {editingSkills && (
                      <button
                        type="button"
                        aria-label={`Remove ${skill}`}
                        onClick={() =>
                          updateUserProfile({
                            skills: user.skills.filter((s) => s !== skill),
                          })
                        }
                        className="hover:text-error cursor-pointer"
                      >
                        <MaterialIcon name="close" className="text-[14px]" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
              {editingSkills && (
                <form onSubmit={handleAddSkill} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    placeholder="Add skill (e.g. C++ DSA)"
                    className="flex-1 rounded-DEFAULT border border-outline-variant px-3 py-1.5 text-body-md focus:border-primary focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              )}
            </section>

            <section className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
              <h2 className="font-title text-title-lg text-deep-navy">Campus Interests</h2>
              <div className="flex flex-wrap gap-2">
                {user.interests.map((interest) => (
                  <span
                    key={interest}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tertiary-95 text-tertiary font-label text-label-md"
                  >
                    <span>{interest}</span>
                    {editingSkills && (
                      <button
                        type="button"
                        aria-label={`Remove ${interest}`}
                        onClick={() =>
                          updateUserProfile({
                            interests: user.interests.filter((i) => i !== interest),
                          })
                        }
                        className="hover:text-error cursor-pointer"
                      >
                        <MaterialIcon name="close" className="text-[14px]" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
              {editingSkills && (
                <form onSubmit={handleAddInterest} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newInterest}
                    onChange={(e) => setNewInterest(e.target.value)}
                    placeholder="Add interest (e.g. Robotics)"
                    className="flex-1 rounded-DEFAULT border border-outline-variant px-3 py-1.5 text-body-md focus:border-primary focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-DEFAULT bg-tertiary text-on-tertiary font-label text-label-md cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              )}
            </section>
          </aside>

          {/* Right: Peer Reviews */}
          <section className="lg:col-span-7 bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-deep-navy">
                Peer Reviews ({user.reviewCount})
              </h2>
              <button
                type="button"
                onClick={() => navigate('trust-safety')}
                className="font-label text-label-lg text-primary hover:underline cursor-pointer"
              >
                Leave a review
              </button>
            </div>

            <div className="flex flex-col gap-4 divide-y divide-outline-variant">
              {reviews.map((rev, idx) => (
                <article
                  key={rev.id}
                  className={`${idx === 0 ? 'pt-2' : 'pt-4'} flex flex-col gap-2`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <ResilientImage
                        src={rev.reviewerAvatar}
                        alt={rev.reviewerName}
                        fallbackName={rev.reviewerName}
                        className="w-9 h-9 rounded-full object-cover shrink-0"
                      />
                      <div>
                        <p className="font-label text-label-lg text-deep-navy">
                          {rev.reviewerName} • {rev.reviewerMeta}
                        </p>
                        <p className="font-label text-label-md text-on-surface-variant">
                          {rev.date}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md tabular-nums shrink-0">
                      {rev.rating}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant">{rev.comment}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
