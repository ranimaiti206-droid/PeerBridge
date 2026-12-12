/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PeerBridgeProvider, usePeerBridge } from './context/PeerBridgeContext';
import { AuthPortal } from './pages/AuthPortal';
import { ExploreRequests } from './pages/ExploreRequests';
import { LandingPage } from './pages/LandingPage';
import { Messages } from './pages/Messages';
import { MyActivities } from './pages/MyActivities';
import { Notifications } from './pages/Notifications';
import { PostRequest } from './pages/PostRequest';
import { RequestDetail } from './pages/RequestDetail';
import { StudentDashboard } from './pages/StudentDashboard';
import { StudentProfile } from './pages/StudentProfile';
import { TrustSafety } from './pages/TrustSafety';

function RouteView() {
  const { route } = usePeerBridge();

  switch (route) {
    case 'landing':
      return <LandingPage />;
    case 'auth':
      return <AuthPortal />;
    case 'dashboard':
      return <StudentDashboard />;
    case 'explore':
      return <ExploreRequests />;
    case 'post-request':
      return <PostRequest />;
    case 'request-detail':
      return <RequestDetail />;
    case 'messages':
      return <Messages />;
    case 'activities':
      return <MyActivities />;
    case 'profile':
      return <StudentProfile />;
    case 'notifications':
      return <Notifications />;
    case 'trust-safety':
      return <TrustSafety />;
    default:
      return <LandingPage />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <PeerBridgeProvider>
        <RouteView />
      </PeerBridgeProvider>
    </ErrorBoundary>
  );
}
