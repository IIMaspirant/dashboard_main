import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
// These were the clerk functionality
// import { useUser } from '@clerk/clerk-react';
import { useApp } from '../context/AppContext.jsx';
import { checkIsApprovedAdmin } from '../utils/adminUtils.js';
import { makeStudentAdmin } from '../services/firebaseService.js';

// These were the clerk functionality
// const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
// const isClerkEnabled = Boolean(
//   clerkPublishableKey &&
//   clerkPublishableKey.startsWith('pk_') &&
//   !clerkPublishableKey.includes('enabled-kodiak')
// );
const isClerkEnabled = false;

// These were the clerk functionality
// const useOptionalUser = isClerkEnabled
//   ? useUser
//   : () => ({ user: null, isSignedIn: false, isLoaded: true });
const useOptionalUser = () => ({ user: null, isSignedIn: false, isLoaded: true });

function RequireSignedIn({ children }) {
  const { isSignedIn, isLoaded } = useOptionalUser();
  const { currentUser, authLoading } = useApp();

  if (authLoading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mb-4"></div>
        <div className="text-xs font-mono uppercase tracking-widest text-gray-500">Checking your sign-in status…</div>
      </div>
    );
  }

  const isUserLoggedIn = isSignedIn || Boolean(currentUser?.email);

  if (!isLoaded) return <div className="p-8 text-center text-xs font-mono">Checking your sign-in status…</div>;
  if (!isUserLoggedIn) return <Navigate to="/auth/sign-in" replace />;

  return children;
}

// Protected Route for Admin views based on isApprovedAdmin
export function ProtectedRouteAdmin() {
  const { user, isSignedIn, isLoaded } = useOptionalUser();
  const { currentUser, authLoading } = useApp();

  if (authLoading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mb-4"></div>
        <div className="text-xs font-mono uppercase tracking-widest text-gray-500">Checking administrator access…</div>
      </div>
    );
  }

  const isUserLoggedIn = isSignedIn || Boolean(currentUser?.email);

  if (!isLoaded) return <div className="p-8 text-center text-xs font-mono">Checking administrator access…</div>;
  if (!isUserLoggedIn) return <Navigate to="/auth/sign-in" replace />;

  const isApprovedAdmin = checkIsApprovedAdmin(user || currentUser, isUserLoggedIn);

  if (!isApprovedAdmin) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 text-center max-w-lg mx-auto">
        <div className="w-16 h-16 bg-yellow-50 dark:bg-yellow-950/50 border-2 border-yellow-500 flex items-center justify-center mb-6">
          <span className="material-symbols-outlined text-3xl text-yellow-600 dark:text-yellow-400">admin_panel_settings</span>
        </div>
        <h2 className="text-2xl font-bold uppercase tracking-tight text-black dark:text-white mb-2">
          Administrator Access Required
        </h2>
        <p className="text-xs text-gray-600 dark:text-gray-400 font-mono mb-6 leading-relaxed">
          You are currently signed in as <span className="font-bold text-black dark:text-white">{currentUser?.email}</span>. This account is registered as a Student.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
          <a
            href="/dashboard"
            className="border border-black dark:border-white/20 bg-black dark:bg-white text-white dark:text-black py-2.5 px-6 text-xs font-mono font-bold uppercase tracking-widest hover:opacity-90 transition-opacity"
          >
            Go to Dashboard
          </a>
          <button
            type="button"
            onClick={async () => {
              await makeStudentAdmin(currentUser.email);
              window.location.reload();
            }}
            className="border border-black dark:border-yellow-500 text-black dark:text-yellow-400 bg-yellow-400 dark:bg-yellow-950/50 py-2.5 px-6 text-xs font-mono font-bold uppercase tracking-widest hover:bg-yellow-500 cursor-pointer transition-colors"
          >
            Grant Admin Role to this Account
          </button>
        </div>
      </div>
    );
  }

  return <Outlet />;
}

// Protected Route for general authenticated student pages
export function ProtectedRouteAuthenticated() {
  return (
    <RequireSignedIn>
      <Outlet />
    </RequireSignedIn>
  );
}

// Protected Route for Mock Tests
export function ProtectedRouteMockTests() {
  return (
    <RequireSignedIn>
      <Outlet />
    </RequireSignedIn>
  );
}
