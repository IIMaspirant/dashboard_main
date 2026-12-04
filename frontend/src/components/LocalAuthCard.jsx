import React, { useState } from 'react';
import { loginUser, registerUser, resetUserPassword, signInWithGoogle } from '../services/firebaseService';

export default function LocalAuthCard({ onLocalSignIn, setView }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const resetForm = () => {
    setName('');
    setEmail('');
    setPassword('');
    setError('');
    setMessage('');
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const userProfile = await signInWithGoogle();
      resetForm();
      if (onLocalSignIn) {
        onLocalSignIn(userProfile);
      }
      if (setView) {
        setView('dashboard');
      }
    } catch (err) {
      console.error('Google sign-in error:', err);
      if (err.code !== 'auth/popup-closed-by-user') {
        const isSafeAppMsg = !err.code && err.message && (
          err.message.includes('pending') ||
          err.message.includes('revoked') ||
          err.message.includes('submitted')
        );
        setError(isSafeAppMsg ? err.message : 'Google sign-in failed. Please try again or contact support.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const userProfile = await loginUser(email, password);
      resetForm();

      if (onLocalSignIn) {
        onLocalSignIn(userProfile);
      }

      if (setView) {
        setView('dashboard');
      }
    } catch (err) {
      console.error('Login error:', err);
      let errMsg = err.message || 'Login failed. Please check your credentials.';
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        errMsg = 'Invalid email or password. Please verify your credentials.';
      } else if (err.code === 'auth/too-many-requests') {
        errMsg = 'Access to this account has been temporarily disabled due to many failed login attempts. You can reset your password or try again later.';
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const userProfile = await registerUser(name, email, password, { 
        status: 'Pending', 
        verified: false,
        autoLogin: false 
      });

      resetForm();

      // If admin pre-approved this account (or admin email), sign directly into dashboard
      if (userProfile?.isAdmin || (userProfile?.verified && userProfile?.status === 'Active')) {
        if (onLocalSignIn) onLocalSignIn(userProfile);
        if (setView) setView('dashboard');
        return;
      }

      // Switch to sign in mode with pending approval guidance
      const registeredEmail = userProfile?.email || email.trim();
      setIsSignUp(false);

      setMessage(
        `Registration submitted for ${registeredEmail}. Check your inbox to verify your email address. Your account also requires administrator approval in the Student Directory before your first sign-in.`
      );
    } catch (err) {
      console.error('Registration error:', err);
      let errMsg = 'Registration failed. Please verify your details and try again.';
      if (err.code === 'auth/email-already-in-use') {
        errMsg = 'This email address is already registered. Please sign in with your password.';
        setIsSignUp(false);
      } else if (err.code === 'auth/weak-password') {
        errMsg = 'Password should be at least 6 characters.';
      } else if (!err.code && err.message && err.message.includes('restricted')) {
        errMsg = err.message;
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter your email address above to receive a password reset link.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await resetUserPassword(cleanEmail);
      setMessage(`If an account exists for ${cleanEmail}, a password reset link has been sent. Please check your inbox and spam folder.`);
    } catch (err) {
      if (err.code === 'auth/user-not-found') {
        // Non-enumerating response: avoid leaking whether an email is registered
        setMessage(`If an account exists for ${cleanEmail}, a password reset link has been sent. Please check your inbox and spam folder.`);
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many reset requests. Please wait a few minutes before trying again.');
      } else {
        setError('Unable to process password reset right now. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-12 flex flex-col justify-center items-center px-4 sm:px-6 w-full max-w-md mx-auto animate-fadeIn">
      {/* Brand Header */}
      <div className="text-center mb-8">
        <h1 className="font-display font-black text-2xl md:text-3xl tracking-tighter uppercase text-black dark:text-white">
          IIMASPIRANT.IN
        </h1>
        <p className="text-[0.625rem] md:text-xs text-gray-500 dark:text-gray-400 font-mono tracking-widest uppercase mt-1">
          The Path to Excellence
        </p>
      </div>

      {/* Auth Card Container */}
      <div className="w-full border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-8 md:p-10 space-y-6 text-left transition-colors">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-black dark:text-white tracking-tight">
            {isSignUp ? 'Create Aspirant Account' : 'Welcome Back'}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {isSignUp 
              ? 'Register your student credentials for administrative review & enrollment.' 
              : 'Sign in to access your CAT preparation dashboard & mocks.'}
          </p>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="p-3.5 border border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs font-mono leading-relaxed space-y-1">
            <div className="flex items-center gap-1.5 font-bold uppercase text-[0.625rem] text-red-800 dark:text-red-300">
              <span className="material-symbols-outlined text-[0.9375rem]">error</span>
              <span>Authentication Notice</span>
            </div>
            <p>{error}</p>
          </div>
        )}

        {/* Global Success / Pending Approval Banner */}
        {message && (
          <div className="p-4 border-2 border-black dark:border-white/30 bg-amber-50 dark:bg-amber-950/30 text-amber-950 dark:text-amber-200 text-xs font-mono leading-relaxed space-y-2">
            <div className="flex items-center gap-1.5 font-bold uppercase text-[0.6875rem] text-amber-900 dark:text-amber-300 tracking-wider">
              <span className="material-symbols-outlined text-[1.125rem]">verified</span>
              <span>Account Registration Submitted</span>
            </div>
            <p className="text-xs font-sans text-gray-800 dark:text-gray-200">
              {message}
            </p>
            <div className="pt-1.5 border-t border-amber-200 dark:border-amber-900/60 text-[0.625rem] font-mono text-amber-800 dark:text-amber-400">
              💡 Tip: Remember your password. You will receive immediate access once approved.
            </div>
          </div>
        )}

        {/* Sign In or Sign Up Form */}
        <form onSubmit={isSignUp ? handleRegister : handleSignIn} className="space-y-4">
          {isSignUp && (
            <div className="space-y-1.5">
              <label htmlFor="local-auth-name" className="block text-[0.5625rem] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Full Name
              </label>
              <input
                id="local-auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g. Ayush Mishra"
                aria-label="Full Name"
                className="w-full p-3 border border-black dark:border-zinc-700 text-xs font-mono outline-none bg-white dark:bg-zinc-900 text-black dark:text-white focus:bg-gray-50 dark:focus:bg-zinc-800 transition-colors"
                disabled={loading}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="local-auth-email" className="block text-[0.5625rem] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Email Address
            </label>
            <input
              id="local-auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="aspirant@iimaspirant.in"
              aria-label="Email Address"
              className="w-full p-3 border border-black dark:border-zinc-700 text-xs font-mono outline-none bg-white dark:bg-zinc-900 text-black dark:text-white focus:bg-gray-50 dark:focus:bg-zinc-800 transition-colors"
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label htmlFor="local-auth-password" className="block text-[0.5625rem] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Password
              </label>
              {!isSignUp && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-[0.5625rem] font-semibold text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline cursor-pointer"
                  disabled={loading}
                >
                  Forgot?
                </button>
              )}
            </div>
            <input
              id="local-auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              aria-label="Password"
              className="w-full p-3 border border-black dark:border-zinc-700 text-xs font-mono outline-none bg-white dark:bg-zinc-900 text-black dark:text-white focus:bg-gray-50 dark:focus:bg-zinc-800 transition-colors"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="w-full bg-black dark:bg-white text-white dark:text-black py-3.5 font-bold uppercase tracking-widest text-xs hover:bg-neutral-800 dark:hover:bg-zinc-200 transition-colors active:scale-[0.98] border border-black dark:border-white/20 font-mono cursor-pointer flex items-center justify-center gap-2"
            disabled={loading}
          >
            {loading 
              ? (isSignUp ? 'REGISTERING ACCOUNT…' : 'SIGNING IN…') 
              : (isSignUp ? 'REGISTER STUDENT ACCOUNT ➔' : 'SIGN IN')}
          </button>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-gray-300 dark:border-zinc-700"></div>
            <span className="flex-shrink mx-3 text-[0.625rem] font-mono uppercase tracking-widest text-gray-400">OR</span>
            <div className="flex-grow border-t border-gray-300 dark:border-zinc-700"></div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full bg-white dark:bg-zinc-900 text-black dark:text-white py-3 border border-black dark:border-zinc-700 font-mono text-xs font-bold uppercase tracking-wider hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.98]"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>Continue with Google</span>
          </button>
        </form>

        {/* Auth Toggle Link */}
        <div className="text-center pt-2 text-xs font-sans">
          {isSignUp ? (
            <>
              <span className="text-gray-500 dark:text-gray-400">Already have an account? </span>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setIsSignUp(false);
                }}
                className="font-bold underline hover:text-gray-700 dark:hover:text-gray-300 text-black dark:text-white cursor-pointer"
                disabled={loading}
              >
                Sign In
              </button>
            </>
          ) : (
            <>
              <span className="text-gray-500 dark:text-gray-400">New to the platform? </span>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setIsSignUp(true);
                }}
                className="font-bold underline hover:text-gray-700 dark:hover:text-gray-300 text-black dark:text-white cursor-pointer"
                disabled={loading}
              >
                Create Account
              </button>
            </>
          )}
        </div>
      </div>

      {/* Quote Banner */}
      <div className="mt-12 pl-4 border-l border-black dark:border-white/40 py-1.5 w-full text-left">
        <p className="text-xs md:text-sm italic font-medium text-black dark:text-gray-300 leading-relaxed font-sans">
          "The distance between dreams and reality is called discipline."
        </p>
      </div>
    </div>
  );
}
