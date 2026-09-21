import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
// These were the clerk functionality
// import { useUser } from '@clerk/clerk-react';
import { useApp } from '../context/AppContext.jsx';
import { checkIsApprovedAdmin } from '../utils/adminUtils.js';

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
  if (!checkIsApprovedAdmin(user || currentUser, isUserLoggedIn)) return <Navigate to="/" replace />;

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
