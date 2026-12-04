import React, { useEffect, useState } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { useApp } from './context/AppContext.jsx';
import { trackPageViewSafe } from './firebase.js';

import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Calculator from './components/Calculator.jsx';
import CheckoutPage from './components/CheckoutPage.jsx';
import AspirantViewsWrapper from './components/AspirantViewsWrapper.jsx';
import AdminViewsWrapper from './components/AdminViewsWrapper.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { LegalDocumentPage, NotFoundPage } from './components/LegalPages.jsx';
import { 
  ProtectedRouteAdmin, 
  ProtectedRouteMockTests, 
  ProtectedRouteAuthenticated 
} from './components/ProtectedRoutes.jsx';

export default function App() {
  const { isCalcOpen, setIsCalcOpen, currentUser } = useApp();
  const location = useLocation();
  const [consentChoice, setConsentChoice] = useState(() => {
    try {
      return typeof window !== 'undefined' ? localStorage.getItem('iimaspirant_cookie_consent') : 'accepted';
    } catch {
      return null;
    }
  });

  useEffect(() => {
    trackPageViewSafe(location.pathname);
  }, [location.pathname, consentChoice]);

  const handleConsent = (choice) => {
    try {
      localStorage.setItem('iimaspirant_cookie_consent', choice);
    } catch {}
    setConsentChoice(choice);
  };

  // Determine current perspective (Admin mode if URL starts with /admin)
  const isAdminMode = location.pathname.startsWith('/admin');
  
  // Decide whether to show the master navigation header and footer (do not show during CBT exam)
  const isExam = location.pathname.endsWith('/exam');
  const showNavbar = !isExam;
  const showFooter = !isExam;

  return (
    <ErrorBoundary>
      <div className={`select-none ${isExam ? 'h-screen overflow-hidden' : 'min-h-screen'} bg-[#f9f9f9] dark:bg-[#0f0f0f] text-[#1b1b1b] dark:text-[#f0f0f0] font-sans antialiased flex flex-col justify-between transition-colors`}>
      {/* 2. PERSISTENT MASTER APP NAVIGATION HEADER */}
      {showNavbar && (
        <Navbar 
          isAdminMode={isAdminMode} 
          onOpenCalculator={() => setIsCalcOpen(true)} 
        />
      )}

      {/* 3. CORE ROUTING ENGINE DISPLAY LAYER */}
      <main className="grow flex flex-col w-full">
        <Routes>
          {/* Initial Visit: Unauthenticated sees Sign In, Authenticated sees Dashboard */}
          <Route 
            path="/" 
            element={currentUser ? <Navigate to="/dashboard" replace /> : <AspirantViewsWrapper view="auth" />} 
          />

          {/* Legacy Public Routes: Redirect to Dashboard (if logged in) or Sign In (if logged out) */}
          <Route path="/home" element={<Navigate to={currentUser ? "/dashboard" : "/auth/sign-in"} replace />} />
          <Route path="/courses" element={<Navigate to={currentUser ? "/dashboard" : "/auth/sign-in"} replace />} />
          <Route path="/courses/:courseId" element={<Navigate to={currentUser ? "/dashboard" : "/auth/sign-in"} replace />} />
          <Route path="/mock-tests" element={<Navigate to={currentUser ? "/dashboard" : "/auth/sign-in"} replace />} />

          {/* Attempting a test and viewing its personal analysis require sign-in */}
          <Route element={<ProtectedRouteMockTests />}>
            <Route path="/mock-tests/:mockId/pre" element={<AspirantViewsWrapper view="pre-test" />} />
            <Route path="/mock-tests/:mockId/exam" element={<AspirantViewsWrapper view="exam" />} />
            <Route path="/mock-tests/:mockId/analysis" element={<AspirantViewsWrapper view="analysis" />} />
          </Route>
          
          {/* Student Dashboard Route (Protected) */}
          <Route element={<ProtectedRouteAuthenticated />}>
            <Route path="/dashboard" element={<AspirantViewsWrapper view="dashboard" />} />
          </Route>
          
          <Route element={<ProtectedRouteAuthenticated />}>
            <Route path="/checkout" element={<CheckoutPage />} />
          </Route>

          {/* Auth Route: If already logged in, transfer to dashboard immediately */}
          <Route 
            path="/auth/*" 
            element={currentUser ? <Navigate to="/dashboard" replace /> : <AspirantViewsWrapper view="auth" />} 
          />

          {/* Public Legal Routes */}
          <Route path="/privacy" element={<LegalDocumentPage type="privacy" />} />
          <Route path="/terms" element={<LegalDocumentPage type="terms" />} />

          {/* Admin Views (Protected) */}
          <Route path="/admin" element={<ProtectedRouteAdmin />}>
            <Route index element={<AdminViewsWrapper view="admin-dashboard" />} />
            <Route path="dashboard" element={<AdminViewsWrapper view="admin-dashboard" />} />
            <Route path="courses" element={<AdminViewsWrapper view="admin-courses" />} />
            <Route path="mocks" element={<AdminViewsWrapper view="admin-mocks" />} />
            <Route path="students" element={<AdminViewsWrapper view="admin-students" />} />
            <Route path="calendar" element={<AdminViewsWrapper view="admin-calendar" />} />
            <Route path="alumni" element={<AdminViewsWrapper view="admin-alumni" />} />
            <Route path="roles" element={<AdminViewsWrapper view="admin-roles" />} />
          </Route>

          {/* Branded 404 Not Found Route */}
          <Route path="*" element={<NotFoundPage isAuthenticated={Boolean(currentUser)} />} />
        </Routes>
      </main>

      {/* 4. DRAGGABLE VIRTUAL SCIENTIFIC CALCULATOR MODAL */}
      <Calculator 
        isOpen={isCalcOpen} 
        onClose={() => setIsCalcOpen(false)} 
      />

      {/* Analytics Consent Notice */}
      {!consentChoice && !isExam && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 border-2 border-black dark:border-white/30 bg-white dark:bg-[#181818] p-4 shadow-xl text-xs font-mono space-y-3">
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
            We use essential session storage for authentication and optional Firebase Analytics to improve platform reliability. Read our{' '}
            <a href="/privacy" className="underline font-bold text-black dark:text-white">Privacy Policy</a>.
          </p>
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => handleConsent('essential')}
              className="px-3 py-1.5 border border-black dark:border-white/20 text-[0.625rem] font-bold uppercase hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={() => handleConsent('accepted')}
              className="px-3 py-1.5 bg-black dark:bg-white text-white dark:text-black text-[0.625rem] font-bold uppercase hover:opacity-90 cursor-pointer"
            >
              Accept Analytics
            </button>
          </div>
        </div>
      )}

      {/* 5. MONOCHROME BRAND DISCIPLINE FOOTER */}
      {showFooter && <Footer />}
    </div>
    </ErrorBoundary>
  );
}
