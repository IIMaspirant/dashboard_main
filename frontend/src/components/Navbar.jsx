import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
// These were the clerk functionality
// import { SignedIn, SignedOut, UserButton, useUser } from '@clerk/clerk-react';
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

// Admin Toggle Button that safely hooks into Clerk status
export function AdminToggleBtn({ isAdminMode, mobile = false, onToggle }) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => {
        if (isAdminMode) {
          navigate('/dashboard');
        } else {
          navigate('/admin');
        }
        if (onToggle) onToggle();
      }}
      className={`border border-black dark:border-white/30 bg-[#fcfcfc] dark:bg-zinc-900 text-black dark:text-white hover:bg-black dark:hover:bg-white hover:text-white dark:hover:text-black px-3.5 py-1.5 md:px-4 md:py-2 text-[0.625rem] md:text-xs font-bold uppercase tracking-widest transition-colors duration-350 active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer ${
        mobile ? 'w-full py-3 text-xs' : ''
      }`}
      title="Toggle admin operations & catalog"
    >
      <span className="material-symbols-outlined text-[1rem]">
        {isAdminMode ? "account_circle" : "admin_panel_settings"}
      </span>
      <span>{isAdminMode ? "Aspirant Mode" : "Admin Mode"}</span>
    </button>
  );
}

export default function Navbar({ isAdminMode, onOpenCalculator }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { currentUser, handleLocalSignOut, theme, toggleTheme } = useApp();
  const isApprovedAdmin = checkIsApprovedAdmin(currentUser, Boolean(currentUser));

  // Close mobile drawer whenever route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const targetHomeUrl = currentUser ? '/dashboard' : '/auth/sign-in';

  return (
    <header className="bg-white dark:bg-[#121212] border-b-2 border-black dark:border-white/20 sticky top-0 z-50 transition-colors">
      <div className="h-20 flex items-center justify-between px-4 md:px-12">
        {/* Branding Logo */}
        <Link 
          to={targetHomeUrl} 
          aria-label="Go to Dashboard"
          className="cursor-pointer select-none group flex items-center"
        >
          <img 
            src="/logo.png" 
            alt="IIMaspirant.in - Dream Big, Fight Hard" 
            className="h-8 md:h-11 w-auto object-contain transition-transform group-hover:scale-105 block dark:hidden"
          />
          <img 
            src="/logo-dark.png" 
            alt="IIMaspirant.in - Dream Big, Fight Hard" 
            className="h-8 md:h-11 w-auto object-contain transition-transform group-hover:scale-105 hidden dark:block"
          />
        </Link>

        {/* Action Controllers (Desktop & Mobile) */}
        <div className="flex items-center gap-3">
          {/* Dark / Light Mode Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            className="border border-black dark:border-white/30 bg-[#fcfcfc] dark:bg-zinc-900 text-black dark:text-white hover:bg-black dark:hover:bg-white hover:text-white dark:hover:text-black p-2 md:px-3.5 md:py-2 text-[0.625rem] md:text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
          >
            <span className="material-symbols-outlined text-[1.125rem]">
              {theme === 'light' ? 'dark_mode' : 'light_mode'}
            </span>
            <span className="hidden sm:inline font-mono uppercase text-[0.6875rem]">
              {theme === 'light' ? 'Dark' : 'Light'}
            </span>
          </button>

          {/* Desktop Admin Mode Toggle */}
          {isApprovedAdmin && (
            <div className="hidden sm:block">
              <AdminToggleBtn isAdminMode={isAdminMode} />
            </div>
          )}

          {/* User Account / Auth Controls */}
          <div className="hidden sm:flex items-center gap-3">
            {currentUser ? (
              <button
                type="button"
                onClick={() => {
                  handleLocalSignOut();
                  navigate('/auth/sign-in');
                }}
                className="border border-red-600 bg-transparent text-red-600 hover:bg-red-600 hover:text-white dark:border-red-500 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white px-3 py-1.5 md:px-4 md:py-2 text-[0.625rem] md:text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer active:scale-95"
              >
                Sign Out
              </button>
            ) : (
              <Link 
                to="/auth/sign-in"
                className="border border-black dark:border-white/30 bg-black dark:bg-white text-white dark:text-black px-4 py-2 text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity"
              >
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle Button (Visible exclusively to approved admins) */}
          {isApprovedAdmin && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="sm:hidden p-2 text-black dark:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors border border-black dark:border-white/30 rounded-xs flex items-center justify-center active:scale-95 cursor-pointer"
              aria-label="Toggle Admin Navigation Menu"
              title="Toggle Admin Menu"
            >
              <span className="material-symbols-outlined text-2xl">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Responsive Mobile Drawer Navigation Menu (Restricted exclusively to approved admins) */}
      {mobileMenuOpen && isApprovedAdmin && (
        <div className="sm:hidden border-t border-black dark:border-white/20 bg-white dark:bg-[#121212] px-6 py-6 space-y-4 animate-fadeIn shadow-2xl">
          {/* Mobile Action Controls & Auth */}
          <div className="space-y-3 font-mono">
            <div className="flex items-center justify-between pb-1 text-[0.6875rem] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              <span>Admin Operations</span>
              <span className="bg-black dark:bg-white text-white dark:text-black px-1.5 py-0.2 text-[0.5625rem] uppercase font-bold">Staff Mode</span>
            </div>
            <AdminToggleBtn isAdminMode={isAdminMode} mobile={true} onToggle={() => setMobileMenuOpen(false)} />

            <div className="pt-3 flex justify-between items-center border-t border-gray-100 dark:border-zinc-800 font-mono text-xs">
              <span className="text-gray-500 dark:text-gray-400 font-bold uppercase">Account</span>
              <button 
                type="button"
                onClick={() => {
                  handleLocalSignOut();
                  navigate('/auth/sign-in');
                  setMobileMenuOpen(false);
                }}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 font-bold uppercase tracking-wider text-xs cursor-pointer active:scale-[0.98] transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
