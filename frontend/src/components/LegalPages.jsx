import React from 'react';
import { Link } from 'react-router-dom';

export function NotFoundPage({ isAuthenticated = false }) {
  return (
    <div className="min-h-[65vh] flex items-center justify-center p-6 md:p-12 font-mono">
      <div className="max-w-lg w-full border-2 border-black dark:border-white/20 bg-white dark:bg-[#181818] p-8 md:p-10 text-center space-y-5">
        <div className="text-4xl font-display font-black tracking-tight text-black dark:text-white">404</div>
        <h1 className="font-display font-black text-xl uppercase tracking-tight text-black dark:text-white">
          Page Not Found
        </h1>
        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
          The page or assessment route you requested does not exist or may have moved.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to={isAuthenticated ? '/dashboard' : '/auth/sign-in'}
            className="bg-black dark:bg-white text-white dark:text-black px-6 py-2.5 text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity"
          >
            {isAuthenticated ? 'Return to Dashboard' : 'Go to Sign In'}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function LegalDocumentPage({ type }) {
  const isPrivacy = type === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms of Service';

  return (
    <div className="p-6 md:p-12 max-w-[56.25rem] mx-auto w-full space-y-6 animate-fadeIn">
      <div className="border-b-2 border-black dark:border-white/20 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-black text-2xl md:text-3xl uppercase tracking-tight text-black dark:text-white">
            {title}
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1">
            IIMaspirant.in • Effective Date: December 2026
          </p>
        </div>
        <Link
          to="/dashboard"
          className="px-4 py-2 border border-black dark:border-white/20 text-xs font-mono font-bold uppercase tracking-wider hover:bg-gray-100 dark:hover:bg-zinc-800 self-start"
        >
          ← Back to App
        </Link>
      </div>

      <div className="border border-amber-500 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs font-mono text-amber-900 dark:text-amber-200 leading-relaxed">
        Notice: This summary reflects the technical data practices currently implemented in IIMaspirant.in. Have qualified legal counsel review entity details and governing law for your jurisdiction prior to commercial launch.
      </div>

      {isPrivacy ? (
        <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-6 md:p-8 space-y-5 text-xs md:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-sm uppercase text-black dark:text-white">1. Data We Collect</h2>
            <p>We store the name, email address, target exam cohort, assigned course/mock access, and mock test attempt scores/responses you submit when registering or completing CBT assessments.</p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-sm uppercase text-black dark:text-white">2. Authentication & Service Providers</h2>
            <p>Account sign-in and database persistence are powered by Google Firebase (Firebase Authentication and Cloud Firestore). Session authentication tokens use browser session storage with automatic idle sign-out. Optional aggregate page-view analytics runs only when you opt in.</p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-sm uppercase text-black dark:text-white">3. Retention & Account Deletion</h2>
            <p>You can delete your account directly from your Student Dashboard (with password or Google re-authentication) or request removal via support@iimaspirant.in.</p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-sm uppercase text-black dark:text-white">4. Contact</h2>
            <p>For privacy inquiries or access requests, email <a href="mailto:support@iimaspirant.in" className="underline font-bold text-black dark:text-white">support@iimaspirant.in</a>.</p>
          </section>
        </div>
      ) : (
        <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-6 md:p-8 space-y-5 text-xs md:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-sm uppercase text-black dark:text-white">1. Platform Access & Eligibility</h2>
            <p>Accounts on IIMaspirant.in are single-user and subject to administrator verification. Course curriculum and mock test access is provisioned per user account by administration.</p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-sm uppercase text-black dark:text-white">2. Assessment Conduct & Content</h2>
            <p>Mock test questions, solutions, and curriculum materials are proprietary to IIMaspirant.in and may not be redistributed, scraped, or shared outside your licensed account. Violation may result in account suspension or revocation.</p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-sm uppercase text-black dark:text-white">3. Enrollment & Support</h2>
            <p>Questions about access, account status, or mock assessments can be sent to <a href="mailto:support@iimaspirant.in" className="underline font-bold text-black dark:text-white">support@iimaspirant.in</a>.</p>
          </section>
        </div>
      )}
    </div>
  );
}
