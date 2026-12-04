import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled application error:', error, info?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f9f9f9] dark:bg-[#0f0f0f] text-[#1b1b1b] dark:text-[#f0f0f0] p-6 font-mono">
          <div className="max-w-md w-full border-2 border-black dark:border-white/20 bg-white dark:bg-[#181818] p-8 text-center space-y-5">
            <span className="material-symbols-outlined text-4xl text-red-600 dark:text-red-400">error</span>
            <h1 className="font-display font-black text-xl uppercase tracking-tight">Something Went Wrong</h1>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              An unexpected error occurred while rendering this view. Please reload the page or return to the dashboard.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 bg-black dark:bg-white text-white dark:text-black text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Reload Page
              </button>
              <a
                href="/dashboard"
                className="px-5 py-2.5 border border-black dark:border-white/20 text-xs font-bold uppercase tracking-wider hover:bg-gray-100 dark:hover:bg-zinc-800"
              >
                Go to Dashboard
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
