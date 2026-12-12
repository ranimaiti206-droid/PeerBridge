import React from 'react';
import { MaterialIcon, PeerBridgeLogo, ResilientImage } from '../components/BrandMark';
import { MobileBottomNav, TopNavBar } from '../components/TopNavBar';
import { usePeerBridge } from '../context/PeerBridgeContext';
import { IMAGES } from '../data/seedData';
import { RequestCategory } from '../types';

const CATEGORIES: Array<{
  title: string;
  filterKey: RequestCategory | 'Other';
  icon: string;
  tone: 'primary' | 'tertiary' | 'neutral';
  description: string;
}> = [
  {
    title: 'Academic Help',
    filterKey: 'Academic Help',
    icon: 'school',
    tone: 'primary',
    description: '1-on-1 concept doubt clearing, lab viva prep, and numericals.',
  },
  {
    title: 'Notes Sharing',
    filterKey: 'Notes Sharing',
    icon: 'menu_book',
    tone: 'tertiary',
    description: 'Clean lecture notes, MAKAUT organizers, and solved question banks.',
  },
  {
    title: 'Project Guidance',
    filterKey: 'Project Guidance',
    icon: 'hub',
    tone: 'primary',
    description: 'Mini-project architecture, IEEE paper formatting, and viva decks.',
  },
  {
    title: 'Design & Presentation',
    filterKey: 'Design & Presentation',
    icon: 'palette',
    tone: 'tertiary',
    description: 'Seminar PPTs, tech-fest posters, Figma wireframes, and reports.',
  },
  {
    title: 'Coding & Technical Help',
    filterKey: 'Coding & Technical Help',
    icon: 'terminal',
    tone: 'primary',
    description: 'Debugging C/Python/Java, React setups, Git, and DSA practice.',
  },
  {
    title: 'Campus Assistance',
    filterKey: 'Campus Assistance',
    icon: 'location_on',
    tone: 'tertiary',
    description: 'Lab manual printouts, hostel parcel pickups, and club coordination.',
  },
  {
    title: 'Other Campus Skills',
    filterKey: 'Other',
    icon: 'more_horiz',
    tone: 'neutral',
    description:
      'Photography for club events, resume proofreading, or placement mock interviews with seniors.',
  },
];

export function LandingPage() {
  const { navigate, requests } = usePeerBridge();

  const featuredRequests = requests.slice(0, 3);

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col pb-16 md:pb-0">
      {/* Consistent Top Navigation */}
      <TopNavBar
        showBrandOnDesktop
        brandTargetRoute="landing"
        hideBack
        rightSlot={
          <>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-DEFAULT text-primary font-label text-label-lg hover:bg-primary-95 transition-colors duration-state-change cursor-pointer whitespace-nowrap"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-DEFAULT bg-primary text-on-primary shadow-sm hover:bg-primary-container transition-colors duration-state-change cursor-pointer whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Join BCET</span>
            </button>
          </>
        }
      />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-surface-container-lowest via-surface to-surface-container-low border-b border-outline-variant">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-primary-95 border border-primary-90 text-primary">
                <MaterialIcon name="verified" className="text-[16px]" />
                <span className="font-label text-label-md">
                  Exclusive to BCET Durgapur Students
                </span>
              </div>

              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-deep-navy text-balance">
                Need Help? Find Your People.
              </h1>

              <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                PeerBridge connects Bengal College of Engineering and Technology students who need
                academic, project, design, or campus help with verified peers ready to step in —
                voluntarily or for an agreed budget.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('explore')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-DEFAULT bg-primary text-on-primary shadow-sm hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change cursor-pointer whitespace-nowrap"
                >
                  <MaterialIcon name="explore" className="text-[20px]" />
                  <span className="font-label text-label-lg">Explore Requests</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('post-request')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-DEFAULT bg-surface-container-lowest text-primary border border-outline-variant shadow-sm hover:bg-primary-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change cursor-pointer whitespace-nowrap"
                >
                  <MaterialIcon name="add_circle" className="text-[20px]" />
                  <span className="font-label text-label-lg">Post a Request</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="rounded-xl overflow-hidden border border-outline-variant shadow-md bg-surface-container-lowest">
                <ResilientImage
                  src={IMAGES.heroIllustration}
                  alt="Illustration of BCET college students collaborating, studying together, and helping each other with laptops and notebooks"
                  fallbackName="BCET PeerBridge"
                  className="w-full h-72 sm:h-96 object-cover"
                />
              </div>
              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:left-6 sm:right-6 bg-surface-container-lowest rounded-card border border-outline-variant p-4 shadow-md flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <ResilientImage
                    src={IMAGES.avatarAnanya}
                    alt="Ananya Sen"
                    fallbackName="Ananya Sen"
                    className="w-10 h-10 rounded-full object-cover border border-outline-variant shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-title text-title-md text-deep-navy truncate">
                      Ananya Sen • ECE 6th Sem
                    </p>
                    <p className="font-label text-label-md text-on-surface-variant truncate">
                      Completed PCB Layout Review with Rohan
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0">
                  Verified
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section id="categories" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-deep-navy">
                Browse Help by Category
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant mt-1">
                From MAKAUT exam prep to final-year project sprints and campus errands.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('explore', { category: 'all' })}
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline cursor-pointer self-start md:self-auto"
            >
              <span>View all requests</span>
              <MaterialIcon name="arrow_forward" className="text-[18px]" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {CATEGORIES.map((cat) => {
              const iconBg =
                cat.tone === 'primary'
                  ? 'bg-primary-95 text-primary'
                  : cat.tone === 'tertiary'
                  ? 'bg-tertiary-95 text-tertiary'
                  : 'bg-surface-container-low text-deep-navy';
              return (
                <button
                  key={cat.title}
                  type="button"
                  onClick={() => navigate('explore', { category: cat.filterKey })}
                  className="text-left bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm hover:border-primary-container transition-colors duration-state-change flex flex-col gap-3 h-full cursor-pointer"
                >
                  <div
                    className={`w-10 h-10 rounded-DEFAULT ${iconBg} flex items-center justify-center`}
                  >
                    <MaterialIcon name={cat.icon} className="text-[20px]" />
                  </div>
                  <h3 className="font-title text-title-md text-deep-navy">{cat.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {cat.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="bg-surface-container-low border-y border-outline-variant py-14 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-deep-navy">
                How PeerBridge Works
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant mt-1">
                Simple, transparent peer collaboration built for busy semester schedules.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-3">
                <div className="w-11 h-11 rounded-DEFAULT bg-primary text-on-primary flex items-center justify-center">
                  <MaterialIcon name="edit_note" className="text-[22px]" />
                </div>
                <h3 className="font-title text-title-lg text-deep-navy">Post what you need</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Describe your task, attach reference files, set a deadline, and choose Voluntary
                  or a clear student budget.
                </p>
              </div>

              <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-3">
                <div className="w-11 h-11 rounded-DEFAULT bg-tertiary text-on-tertiary flex items-center justify-center">
                  <MaterialIcon name="handshake" className="text-[22px]" />
                </div>
                <h3 className="font-title text-title-lg text-deep-navy">
                  Connect with a verified peer
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Review offers from verified BCET classmates and seniors, check their ratings, and
                  chat directly.
                </p>
              </div>

              <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-3">
                <div className="w-11 h-11 rounded-DEFAULT bg-deep-navy text-on-primary flex items-center justify-center">
                  <MaterialIcon name="task_alt" className="text-[22px]" />
                </div>
                <h3 className="font-title text-title-lg text-deep-navy">Complete and review</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Meet at the central library or collaborate online, mark the task complete, and
                  leave a helpful review.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Student Requests */}
        <section id="featured" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-deep-navy">
                Featured Campus Requests
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant mt-1">
                Live help requests from BCET students across departments.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('explore')}
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline cursor-pointer self-start md:self-auto"
            >
              <span>Explore all requests</span>
              <MaterialIcon name="arrow_forward" className="text-[18px]" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {featuredRequests.map((req) => (
              <article
                key={req.id}
                className="bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col justify-between gap-5 h-full"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-primary-95 text-primary font-label text-label-md">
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
                  <h3 className="font-title text-title-lg text-deep-navy">{req.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">{req.summary}</p>
                </div>
                <footer className="pt-4 border-t border-outline-variant flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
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
                    className="font-label text-label-lg text-primary hover:underline cursor-pointer shrink-0"
                  >
                    View
                  </button>
                </footer>
              </article>
            ))}
          </div>
        </section>

        {/* Trust & Safety Section */}
        <section id="trust-safety" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 lg:pb-24">
          <div className="rounded-xl bg-gradient-to-r from-deep-navy to-primary p-8 lg:p-12 text-on-primary shadow-md grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-surface-container-lowest/15 text-on-primary">
                <MaterialIcon name="shield" className="text-[16px]" />
                <span className="font-label text-label-md">Campus Trust &amp; Safety</span>
              </div>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-primary text-balance">
                Built exclusively for verified BCET students.
              </h2>
              <p className="font-body text-body-lg text-on-primary-container max-w-prose">
                Every account requires an active BCET Durgapur roll number and college email
                verification. Transparent peer reviews, in-app messaging, and one-click reporting
                keep our campus community respectful and safe.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('trust-safety')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-DEFAULT bg-surface-container-lowest text-deep-navy font-label text-label-lg hover:bg-primary-95 transition-colors duration-state-change cursor-pointer"
                >
                  <span>Read Community Guidelines</span>
                  <MaterialIcon name="arrow_forward" className="text-[18px]" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-card bg-surface-container-lowest/10 border border-on-primary/20 p-4 flex flex-col gap-2">
                <MaterialIcon name="badge" className="text-[24px] text-inverse-primary" />
                <h3 className="font-title text-title-md text-on-primary">ID &amp; Email Verified</h3>
                <p className="font-body text-body-md text-on-primary-container">
                  Only @bcetdgp.ac.in students can post or apply.
                </p>
              </div>
              <div className="rounded-card bg-surface-container-lowest/10 border border-on-primary/20 p-4 flex flex-col gap-2">
                <MaterialIcon name="gavel" className="text-[24px] text-inverse-primary" />
                <h3 className="font-title text-title-md text-on-primary">Report &amp; Block</h3>
                <p className="font-body text-body-md text-on-primary-container">
                  Fast moderation for any academic misuse or spam.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-surface-container-lowest border-t border-outline-variant py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <PeerBridgeLogo size="sm" />
            <div>
              <p className="font-title text-title-md text-deep-navy">PeerBridge</p>
              <p className="font-label text-label-md text-on-surface-variant">
                Your Campus. Your Skills. Your Community. • BCET Durgapur, West Bengal
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('explore')}
              className="font-label text-label-md text-on-surface-variant hover:text-primary cursor-pointer"
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="font-label text-label-md text-on-surface-variant hover:text-primary cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('trust-safety')}
              className="font-label text-label-md text-on-surface-variant hover:text-primary cursor-pointer"
            >
              Trust &amp; Safety
            </button>
          </div>
        </div>
      </footer>
      <MobileBottomNav />
    </div>
  );
}
