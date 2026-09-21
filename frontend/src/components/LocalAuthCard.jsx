import React, { useState } from 'react';

export default function LocalAuthCard({ onLocalSignIn, setView }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isPendingApproval, setIsPendingApproval] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // These were the OTP email verification functionality
  /*
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otp, setOtp] = useState('');
  */
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });

      let data = {};
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      }

      if (!response.ok) {
        throw new Error(data.message || 'Login failed. Please check your credentials.');
      }

      if (!data.user) {
        throw new Error(data.message || 'Server did not return user details. Please check your connection to backend.');
      }

      // Store tokens
      if (data.accessToken) {
        localStorage.setItem('accessToken', data.accessToken);
      }
      if (data.refreshToken) {
        localStorage.setItem('refreshToken', data.refreshToken);
      }

      // Sync user context
      if (onLocalSignIn) {
        onLocalSignIn(data.user.username || 'Aspirant', data.user.email || email);
      }

      if (setView) {
        setView('dashboard');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      let data = {};
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      }

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed.');
      }

      // Transition to pending approval state
      setIsPendingApproval(true);
      setMessage(data.message || 'Registration submitted! Please wait, you will be approved by our team and we will let you know through mail.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // These were the OTP email verification functionality
  /*
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
        }),
      });

      let data = {};
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      }

      if (!response.ok) {
        throw new Error(data.message || 'OTP verification failed.');
      }

      alert('Email verified successfully! You can now log in.');
      setIsVerifyingOtp(false);
      setIsSignUp(false);
      setPassword('');
      setOtp('');
      setMessage('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  */

  return (
    <div className="py-12 flex flex-col justify-center items-center px-4 sm:px-6 w-full max-w-md mx-auto animate-fadeIn">
      {/* Brand Header */}
      <div className="text-center mb-8">
        <h1 className="font-display font-black text-2xl md:text-3xl tracking-tighter uppercase text-black dark:text-white">
          IIMASPIRANT.IN
        </h1>
        <p className="text-[10px] md:text-xs text-gray-500 dark:text-gray-400 font-mono tracking-widest uppercase mt-1">
          The Path to Excellence
        </p>
      </div>

      {/* Auth Card Container */}
      <div className="w-full border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-8 md:p-10 space-y-6 text-left transition-colors">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-black dark:text-white tracking-tight">
            {isPendingApproval ? 'Registration Submitted' : isSignUp ? 'Create Account' : 'Welcome Back'}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {isPendingApproval 
              ? 'Your application is awaiting team review.' 
              : isSignUp 
                ? 'Sign up to start your preparation.' 
                : 'Sign in to continue your preparation.'}
          </p>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="p-3 border border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 text-xs font-mono">
            ⚠️ {error}
          </div>
        )}

        {/* Global Info/Success Banner */}
        {message && (
          <div className="p-3 border border-black dark:border-white/20 bg-gray-50 dark:bg-zinc-900 text-black dark:text-white text-xs font-mono">
            ℹ️ {message}
          </div>
        )}

        {isPendingApproval ? (
          /* Pending Team Approval View */
          <div className="space-y-6 text-center animate-fadeIn py-2">
            <div className="mx-auto w-14 h-14 bg-yellow-50 dark:bg-yellow-950/50 border-2 border-black dark:border-yellow-500 flex items-center justify-center">
              <span className="material-symbols-outlined text-3xl text-black dark:text-yellow-400">hourglass_top</span>
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest bg-yellow-100 dark:bg-yellow-950 text-yellow-900 dark:text-yellow-300 border border-yellow-400 dark:border-yellow-600 px-2.5 py-0.5 inline-block">
                Approval Pending
              </span>
              <h3 className="font-display font-black text-xl uppercase tracking-tight text-black dark:text-white">
                Under Review By Our Team
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-400 font-sans leading-relaxed max-w-sm mx-auto">
                Please wait, your account will be reviewed and approved by our team. We will let you know through mail once your access is activated.
              </p>
            </div>

            {/* Remember Credentials Banner */}
            <div className="border border-black dark:border-yellow-600/40 bg-yellow-50 dark:bg-yellow-950/30 p-3.5 text-left font-mono text-xs flex items-start gap-2.5">
              <span className="material-symbols-outlined text-black dark:text-yellow-400 text-base shrink-0 mt-0.5">key</span>
              <div>
                <p className="font-bold uppercase tracking-wider text-black dark:text-yellow-300 text-[11px]">Important Notice</p>
                <p className="text-gray-800 dark:text-gray-300 text-[11px] font-sans mt-0.5 leading-snug">
                  Till that time, please remember your credentials (email &amp; password) so you can sign in once your account is activated.
                </p>
              </div>
            </div>

            <div className="border border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 p-4 text-left font-mono text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400 uppercase text-[10px]">Aspirant:</span>
                <span className="font-bold text-black dark:text-white">{name || "Registered Aspirant"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400 uppercase text-[10px]">Email ID:</span>
                <span className="font-bold text-black dark:text-white">{email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400 uppercase text-[10px]">Status:</span>
                <span className="font-bold text-yellow-800 dark:text-yellow-400">Pending Approval ⏳</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsPendingApproval(false);
                setIsSignUp(false);
                setPassword('');
                setMessage('');
                setError('');
              }}
              className="w-full bg-black dark:bg-white text-white dark:text-black py-3.5 font-bold uppercase tracking-widest text-xs hover:bg-neutral-800 dark:hover:bg-zinc-200 transition-colors active:scale-[0.98] border border-black dark:border-white/20 font-mono cursor-pointer flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Back to Sign In</span>
            </button>
          </div>
        ) : (
          /* Sign In or Sign Up Form */
          <form onSubmit={isSignUp ? handleRegister : handleSignIn} className="space-y-4">
            {isSignUp && (
              <div className="space-y-1.5">
                <label htmlFor="local-auth-name" className="block text-[9px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Full Name
                </label>
                <input
                  id="local-auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="John Doe"
                  aria-label="Full Name"
                  className="w-full p-3 border border-black dark:border-zinc-700 text-xs font-mono outline-none bg-white dark:bg-zinc-900 text-black dark:text-white focus:bg-gray-50 dark:focus:bg-zinc-800 transition-colors"
                  disabled={loading}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="local-auth-email" className="block text-[9px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Email Address
              </label>
              <input
                id="local-auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="aspirant@iim.ac.in"
                aria-label="Email Address"
                className="w-full p-3 border border-black dark:border-zinc-700 text-xs font-mono outline-none bg-white dark:bg-zinc-900 text-black dark:text-white focus:bg-gray-50 dark:focus:bg-zinc-800 transition-colors"
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label htmlFor="local-auth-password" className="block text-[9px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Password
                </label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={() => alert("Password reset is disabled for local demo profiles.")}
                    className="text-[9px] font-semibold text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline cursor-pointer"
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
              className="w-full bg-black dark:bg-white text-white dark:text-black py-3.5 font-bold uppercase tracking-widest text-xs hover:bg-neutral-800 dark:hover:bg-zinc-200 transition-colors active:scale-[0.98] border border-black dark:border-white/20 font-mono cursor-pointer flex items-center justify-center"
              disabled={loading}
            >
              {loading 
                ? (isSignUp ? 'REGISTERING...' : 'SIGNING IN...') 
                : (isSignUp ? 'CREATE ACCOUNT' : 'SIGN IN')}
            </button>
          </form>
        )}

        {/* Auth Toggle Link */}
        {!isPendingApproval && (
          <div className="text-center pt-2 text-xs font-sans">
            {isSignUp ? (
              <>
                <span className="text-gray-500 dark:text-gray-400">Already have an account? </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(false);
                    setName('');
                    setError('');
                    setMessage('');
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
                    setIsSignUp(true);
                    setName('');
                    setError('');
                    setMessage('');
                  }}
                  className="font-bold underline hover:text-gray-700 dark:hover:text-gray-300 text-black dark:text-white cursor-pointer"
                  disabled={loading}
                >
                  Create Account
                </button>
              </>
            )}
          </div>
        )}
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
