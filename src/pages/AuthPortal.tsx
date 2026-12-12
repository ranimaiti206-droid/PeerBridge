import React, { useState } from 'react';
import { MaterialIcon } from '../components/BrandMark';
import { MobileBottomNav, TopNavBar } from '../components/TopNavBar';
import { IMAGES } from '../data/seedData';
import { usePeerBridge } from '../context/PeerBridgeContext';
import { StudentUser } from '../types';

const DEPARTMENTS = [
  { full: 'Computer Science & Engineering (CSE)', short: 'CSE' },
  { full: 'Information Technology (IT)', short: 'IT' },
  { full: 'Electronics & Comm. (ECE)', short: 'ECE' },
  { full: 'Electrical Engineering (EE)', short: 'EE' },
  { full: 'Mechanical Engineering (ME)', short: 'ME' },
  { full: 'Civil Engineering (CE)', short: 'CE' },
];

const SEMESTERS = [
  { full: '1st Semester', short: '1st Sem' },
  { full: '2nd Semester', short: '2nd Sem' },
  { full: '3rd Semester', short: '3rd Sem' },
  { full: '4th Semester', short: '4th Sem' },
  { full: '5th Semester', short: '5th Sem' },
  { full: '6th Semester', short: '6th Sem' },
  { full: '7th Semester', short: '7th Sem' },
  { full: '8th Semester', short: '8th Sem' },
];

const CAMPUS_ACCOUNTS: Array<Partial<StudentUser> & { email: string; name: string }> = [
  {
    name: 'Aarav Chatterjee',
    rollNumber: 'BCET/CSE/23/042',
    email: 'aarav.cse23@bcetdgp.ac.in',
    department: 'Computer Science & Engineering (CSE)',
    departmentShort: 'CSE',
    semester: '5th Semester',
    semesterShort: '5th Sem',
    avatar: IMAGES.avatarAarav,
    verified: true,
  },
  {
    name: 'Sneha Roy',
    rollNumber: 'BCET/IT/23/018',
    email: 'sneha.it23@bcetdgp.ac.in',
    department: 'Information Technology (IT)',
    departmentShort: 'IT',
    semester: '5th Semester',
    semesterShort: '5th Sem',
    avatar: IMAGES.avatarSneha,
    verified: true,
  },
  {
    name: 'Ananya Sen',
    rollNumber: 'BCET/EE/22/009',
    email: 'ananya.ee22@bcetdgp.ac.in',
    department: 'Electrical Engineering (EE)',
    departmentShort: 'EE',
    semester: '7th Semester',
    semesterShort: '7th Sem',
    avatar: IMAGES.avatarAnanya,
    verified: true,
  },
  {
    name: 'Rohan Das',
    rollNumber: 'BCET/ECE/22/031',
    email: 'rohan.ece22@bcetdgp.ac.in',
    department: 'Electronics & Comm. (ECE)',
    departmentShort: 'ECE',
    semester: '6th Semester',
    semesterShort: '6th Sem',
    avatar: IMAGES.avatarRohan,
    verified: true,
  },
];

export function AuthPortal() {
  const {
    navigate,
    user,
    updateUserProfile,
    firebaseUser,
    authReady,
    authBusy,
    authError,
    authErrorDetail,
    signInWithGoogle,
    signInWithGoogleRedirect,
    signOutFirebase,
    clearAuthError,
  } = usePeerBridge();
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [verificationState, setVerificationState] = useState<'verified' | 'pending'>('verified');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regRoll, setRegRoll] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDept, setRegDept] = useState(DEPARTMENTS[0].full);
  const [regSem, setRegSem] = useState('5th Semester');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regEmailError, setRegEmailError] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState(user.email);
  const [loginPassword, setLoginPassword] = useState('••••••••••');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  // Success alert
  const [authSuccess, setAuthSuccess] = useState<'none' | 'register' | 'login'>('none');

  const handleGoogleSignIn = async () => {
    clearAuthError();
    await signInWithGoogle();
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = regEmail.trim().toLowerCase();
    if (!trimmedEmail.endsWith('@bcetdgp.ac.in')) {
      setRegEmailError(true);
      return;
    }
    setRegEmailError(false);

    const deptObj = DEPARTMENTS.find((d) => d.full === regDept) || DEPARTMENTS[0];
    const semObj = SEMESTERS.find((s) => s.full === regSem) || SEMESTERS[4];
    updateUserProfile({
      name: regName.trim() || user.name,
      rollNumber: regRoll.trim().toUpperCase() || user.rollNumber,
      email: trimmedEmail,
      department: deptObj.full,
      departmentShort: deptObj.short,
      semester: semObj.full,
      semesterShort: semObj.short,
      verified: true,
    });
    setAuthSuccess('register');
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emailLower = loginEmail.trim().toLowerCase();
    const known = CAMPUS_ACCOUNTS.find((a) => a.email.toLowerCase() === emailLower);
    if (known) {
      updateUserProfile(known);
    } else if (emailLower) {
      const localPart = emailLower.split('@')[0] || 'student';
      const formattedName = localPart
        .split(/[._-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1).replace(/\d+$/, ''))
        .join(' ');
      updateUserProfile({
        name: formattedName || user.name,
        email: emailLower,
        verified: true,
      });
    }
    setAuthSuccess('login');
  };

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col pb-16 md:pb-0">
      {/* Consistent Top Navigation with Back Button */}
      <TopNavBar
        pageTitle="Student Portal"
        backFallback="landing"
        showBrandOnDesktop
        brandTargetRoute="landing"
        rightSlot={
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors duration-state-change cursor-pointer whitespace-nowrap"
          >
            <span>Dashboard</span>
          </button>
        }
      />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Campus Verification Status & Info */}
          <aside className="lg:col-span-5 flex flex-col gap-5">
            <div className="bg-gradient-to-br from-deep-navy to-primary rounded-card p-6 text-on-primary shadow-md flex flex-col gap-4">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-surface-container-lowest/15">
                <MaterialIcon name="verified_user" className="text-[16px]" />
                <span className="font-label text-label-md">BCET Campus Gate</span>
              </div>
              <h1 className="font-headline text-headline-md text-on-primary">
                Your Campus. Your Skills. Your Community.
              </h1>
              <p className="font-body text-body-md text-on-primary-container">
                Sign in with your Bengal College of Engineering &amp; Technology credentials to post
                help requests, apply to assist peers, and message classmates safely.
              </p>
            </div>

            {/* College Verification Status Card */}
            <div className="bg-surface-container-lowest rounded-card border border-outline-variant p-5 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-title-md text-deep-navy">
                  College Verification Status
                </span>
                {verificationState === 'pending' ? (
                  <span className="px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-md shrink-0">
                    Pending OTP
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0">
                    Verified BCET
                  </span>
                )}
              </div>

              <p className="font-body text-body-md text-on-surface-variant">
                {verificationState === 'pending' ? (
                  'A 6-digit verification code has been sent to your @bcetdgp.ac.in email. Enter it to activate your profile.'
                ) : (
                  <>
                    Email domain{' '}
                    <span className="font-mono text-mono-md text-deep-navy">@bcetdgp.ac.in</span>{' '}
                    and student roll number are cross-checked before unlocking messaging.
                  </>
                )}
              </p>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setVerificationState('verified')}
                  className={`px-3 py-1.5 rounded-DEFAULT font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                    verificationState === 'verified'
                      ? 'bg-primary-95 text-primary ring-1 ring-primary-90'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-primary-95'
                  }`}
                >
                  Preview Verified
                </button>
                <button
                  type="button"
                  onClick={() => setVerificationState('pending')}
                  className={`px-3 py-1.5 rounded-DEFAULT font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                    verificationState === 'pending'
                      ? 'bg-warning-container text-on-warning-container ring-1 ring-warning/30'
                      : 'bg-warning-container/60 text-on-warning-container hover:bg-warning-container'
                  }`}
                >
                  Preview Pending
                </button>
              </div>
            </div>
          </aside>

          {/* Right: Auth Card */}
          <section className="lg:col-span-7 bg-surface-container-lowest rounded-card border border-outline-variant p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            {/* Firebase Google Authentication */}
            <div className="p-4 rounded-DEFAULT border border-outline-variant bg-surface-container-low flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MaterialIcon name="cloud_sync" className="text-[20px] text-primary" />
                  <span className="font-title text-title-md text-deep-navy">
                    Firebase Cloud Sync
                  </span>
                </div>
                {authReady && firebaseUser ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                    {firebaseUser.emailVerified ? 'Verified Account' : 'Unverified Email'}
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label text-label-md">
                    Guest / Local Mode
                  </span>
                )}
              </div>

              {authReady && firebaseUser ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-body-md text-on-surface-variant">
                    Signed in as{' '}
                    <span className="font-label text-deep-navy">
                      {firebaseUser.displayName || user.name}
                    </span>{' '}
                    (<span className="font-mono text-mono-md">{firebaseUser.email}</span>)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('dashboard')}
                      className="px-3 py-1.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors cursor-pointer"
                    >
                      Open Dashboard
                    </button>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void signOutFirebase()}
                      className="px-3 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface-container-lowest text-deep-navy font-label text-label-md hover:bg-surface-container-high transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {authBusy ? 'Signing out...' : 'Sign Out'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="font-body text-body-md text-on-surface-variant">
                      Sign in with Google to sync requests, offer notes, and real-time chats to Cloud Firestore.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={() => void handleGoogleSignIn()}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-DEFAULT bg-surface-container-lowest border border-outline-variant text-deep-navy font-label text-label-lg hover:border-primary hover:bg-primary-95 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <MaterialIcon name="login" className="text-[18px] text-primary" />
                        <span>{authBusy ? 'Signing in...' : 'Continue with Google'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={() => void signInWithGoogleRedirect()}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-DEFAULT border border-outline-variant bg-surface-container-lowest text-on-surface-variant font-label text-label-md hover:text-deep-navy hover:border-primary transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <MaterialIcon name="open_in_browser" className="text-[16px]" />
                        <span>Redirect Sign-In</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-DEFAULT bg-error-container/60 border border-error/30 text-on-error-container flex flex-col gap-2.5"
                >
                  <div className="flex items-start gap-2">
                    <MaterialIcon name="error_outline" className="text-[18px] text-error shrink-0 mt-0.5" />
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-error">
                        Google Sign-In failed
                        {authErrorDetail?.code ? ` (${authErrorDetail.code})` : ''}
                      </span>
                      <p className="font-body text-body-md text-deep-navy">{authError}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pl-6">
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleGoogleSignIn()}
                      className="px-3 py-1.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors cursor-pointer disabled:opacity-60"
                    >
                      Retry Popup
                    </button>
                    {authErrorDetail?.canTryRedirect !== false && (
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={() => void signInWithGoogleRedirect()}
                        className="px-3 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface-container-lowest text-deep-navy font-label text-label-md hover:bg-surface-container-high transition-colors cursor-pointer disabled:opacity-60"
                      >
                        Try Redirect Sign-In
                      </button>
                    )}
                    {authErrorDetail?.inIframe && typeof window !== 'undefined' && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface-container-lowest text-primary font-label text-label-md hover:underline"
                      >
                        <MaterialIcon name="open_in_new" className="text-[15px]" />
                        <span>Open in New Tab</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="w-full">
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 gap-1 p-1 rounded-DEFAULT bg-surface-container-low border border-outline-variant"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'register'}
                  onClick={() => {
                    setAuthTab('register');
                    setAuthSuccess('none');
                  }}
                  className={`py-2.5 rounded-sm font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
                    authTab === 'register'
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Student Registration
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'login'}
                  onClick={() => {
                    setAuthTab('login');
                    setAuthSuccess('none');
                  }}
                  className={`py-2.5 rounded-sm font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
                    authTab === 'login'
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Student Login
                </button>
              </div>

              {/* Success Alert */}
              {authSuccess !== 'none' && (
                <div className="mt-5 p-4 rounded-DEFAULT bg-success-container text-on-success-container flex items-start gap-3">
                  <MaterialIcon name="check_circle" className="text-[20px] shrink-0" />
                  <div>
                    <p className="font-label text-label-lg">
                      {authSuccess === 'register'
                        ? 'Verification email sent!'
                        : 'Signed in to PeerBridge!'}
                    </p>
                    <p className="font-body text-body-md">
                      {authSuccess === 'register'
                        ? 'Check your @bcetdgp.ac.in inbox or continue straight to your Student Dashboard.'
                        : 'Your BCET session is active. Continue to your Student Dashboard.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('dashboard')}
                      className="inline-flex items-center gap-1 mt-2 font-label text-label-lg underline cursor-pointer"
                    >
                      Go to Dashboard
                    </button>
                  </div>
                </div>
              )}

              {/* Register Panel */}
              {authTab === 'register' && (
                <form
                  role="tabpanel"
                  className="mt-6 flex flex-col gap-4"
                  onSubmit={handleRegisterSubmit}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-lg text-deep-navy">Full Name</span>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="e.g. Aarav Chatterjee"
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-lg text-deep-navy">
                        Student ID / Roll Number
                      </span>
                      <input
                        type="text"
                        required
                        value={regRoll}
                        onChange={(e) => setRegRoll(e.target.value)}
                        placeholder="BCET/CSE/23/042"
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-mono text-mono-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-lg text-deep-navy">College Email</span>
                    <div className="relative flex items-center">
                      <MaterialIcon
                        name="mail"
                        className="text-[18px] text-on-surface-variant absolute left-3.5 pointer-events-none"
                      />
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => {
                          setRegEmail(e.target.value);
                          if (regEmailError) setRegEmailError(false);
                        }}
                        placeholder="aarav.cse23@bcetdgp.ac.in"
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest pl-10 pr-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
                      />
                    </div>
                    {regEmailError && (
                      <span role="alert" className="font-label text-label-md text-error">
                        Please use your official @bcetdgp.ac.in email address.
                      </span>
                    )}
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-lg text-deep-navy">Department</span>
                      <select
                        value={regDept}
                        onChange={(e) => setRegDept(e.target.value)}
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept.short} value={dept.full}>
                            {dept.full}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-lg text-deep-navy">Semester</span>
                      <select
                        value={regSem}
                        onChange={(e) => setRegSem(e.target.value)}
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
                      >
                        {SEMESTERS.map((sem) => (
                          <option key={sem.short} value={sem.full}>
                            {sem.full}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-lg text-deep-navy">Password</span>
                    <div className="relative flex items-center">
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 pr-11 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Toggle password visibility"
                        onClick={() => setShowRegPassword((s) => !s)}
                        className="absolute right-3 text-on-surface-variant hover:text-deep-navy cursor-pointer"
                      >
                        <MaterialIcon
                          name={showRegPassword ? 'visibility_off' : 'visibility'}
                          className="text-[20px]"
                        />
                      </button>
                    </div>
                  </label>

                  <button
                    type="submit"
                    className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-DEFAULT bg-primary text-on-primary shadow-sm hover:bg-primary-container transition-colors duration-state-change cursor-pointer"
                  >
                    <span className="font-label text-label-lg">
                      Create Verified Student Account
                    </span>
                  </button>
                </form>
              )}

              {/* Login Panel */}
              {authTab === 'login' && (
                <form
                  role="tabpanel"
                  className="mt-6 flex flex-col gap-4"
                  onSubmit={handleLoginSubmit}
                >
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-lg text-deep-navy">College Email</span>
                    <div className="relative flex items-center">
                      <MaterialIcon
                        name="mail"
                        className="text-[18px] text-on-surface-variant absolute left-3.5 pointer-events-none"
                      />
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest pl-10 pr-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-lg text-deep-navy">Password</span>
                      <button
                        type="button"
                        onClick={() => setForgotSent(true)}
                        className="font-label text-label-md text-primary hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative flex items-center">
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-3.5 pr-11 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Toggle password visibility"
                        onClick={() => setShowLoginPassword((s) => !s)}
                        className="absolute right-3 text-on-surface-variant hover:text-deep-navy cursor-pointer"
                      >
                        <MaterialIcon
                          name={showLoginPassword ? 'visibility_off' : 'visibility'}
                          className="text-[20px]"
                        />
                      </button>
                    </div>
                    {forgotSent && (
                      <span className="font-label text-label-md text-success">
                        Password reset link sent to {loginEmail}.
                      </span>
                    )}
                  </label>

                  <div className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface-variant">
                      Switch BCET Student Account:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {CAMPUS_ACCOUNTS.map((acct) => (
                        <button
                          key={acct.email}
                          type="button"
                          onClick={() => setLoginEmail(acct.email)}
                          className={`px-2.5 py-1 rounded-DEFAULT border font-label text-label-md cursor-pointer transition-colors duration-state-change ${
                            loginEmail.trim().toLowerCase() === acct.email
                              ? 'border-primary bg-primary-95 text-primary'
                              : 'border-outline-variant bg-surface-container-low text-deep-navy hover:bg-surface-container-high'
                          }`}
                        >
                          {acct.name} ({acct.departmentShort})
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-DEFAULT bg-primary text-on-primary shadow-sm hover:bg-primary-container transition-colors duration-state-change cursor-pointer"
                  >
                    <span className="font-label text-label-lg">Sign In to PeerBridge</span>
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      </main>
      <MobileBottomNav />
    </div>
  );
}
