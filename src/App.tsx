/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { DemoAuthProvider } from './context/DemoAuthContext';
import { ToastProvider } from './context/ToastContext';
import { CommunityProvider } from './context/CommunityContext';
import { LandingPage } from './pages/LandingPage';
import { SignIn } from './pages/SignIn';
import { SignUp } from './pages/SignUp';
import { Dashboard } from './pages/Dashboard';
import { PublicPublicationPage } from './pages/PublicPublicationPage';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { PublicCollectionPage } from './pages/PublicCollectionPage';
import { CopyrightComplaintPage } from './pages/CopyrightComplaintPage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace('#', ''));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <DemoAuthProvider>
            <CommunityProvider>
              <BrowserRouter>
                <ScrollToTop />
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/signin" element={<SignIn />} />
                  <Route path="/signup" element={<SignUp />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/community" element={<Dashboard initialTab="community" />} />
                  <Route path="/studio" element={<Dashboard initialTab="studio" />} />
                  <Route path="/classrooms" element={<Dashboard initialTab="classrooms" />} />
                  <Route path="/institutions" element={<Dashboard initialTab="institutions" />} />
                  <Route path="/moderation" element={<Dashboard initialTab="moderation" />} />
                  <Route path="/p/:slug" element={<PublicPublicationPage />} />
                  <Route path="/c/:slug" element={<PublicCollectionPage />} />
                  <Route path="/u/:username" element={<PublicProfilePage />} />
                  <Route path="/copyright" element={<CopyrightComplaintPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </CommunityProvider>
          </DemoAuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
