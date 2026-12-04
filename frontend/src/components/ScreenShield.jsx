import React, { useState, useEffect, useCallback } from 'react';

/**
 * ScreenShield Component
 * Comprehensive Anti-Screenshot, Anti-Copy, Anti-DevTools & Focus Protection Shield.
 * 
 * Capabilities:
 * 1. Blocks Right-Click / Context Menu.
 * 2. Intercepts PrintScreen, F12, DevTools shortcuts (Ctrl+Shift+I, Cmd+Opt+I, Ctrl+U, Ctrl+P, Ctrl+S).
 * 3. Detects Window Blur / Snipping Tool activation (Win+Shift+S, macOS screenshot shortcuts, app switching)
 *    and blacks out / blurs test content instantly to prevent captured screenshots.
 * 4. Logs focus-loss warnings to deter proctoring evasion.
 */
export default function ScreenShield({ 
  isActive = true, 
  user = null,
  onFocusLost = null, 
  children 
}) {
  const [isWindowBlurred, setIsWindowBlurred] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [warningText, setWarningText] = useState('');
  const [blurCount, setBlurCount] = useState(0);

  const triggerWarning = useCallback((msg) => {
    setWarningText(msg);
    setShowWarning(true);
    const timer = setTimeout(() => {
      setShowWarning(false);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isActive) return;

    // 1. Right Click Blocker
    const handleContextMenu = (e) => {
      e.preventDefault();
      triggerWarning("⚠️ Right-click and context menu are disabled in the secure exam environment.");
      return false;
    };

    // 2. Keystroke & Shortcut Interceptor
    const handleKeyDown = (e) => {
      // PrintScreen key
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        e.preventDefault();
        triggerWarning("🔒 Screenshot attempt detected and blocked.");
        // Temporarily flash blur shield
        setIsWindowBlurred(true);
        setTimeout(() => setIsWindowBlurred(false), 2000);
        return false;
      }

      // DevTools (F12, Ctrl+Shift+I / Cmd+Opt+I, Ctrl+Shift+J / Cmd+Opt+J, Ctrl+Shift+C / Cmd+Opt+C)
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c'))
      ) {
        e.preventDefault();
        triggerWarning("🔒 Developer tools inspection is prohibited.");
        return false;
      }

      // View Source (Ctrl+U / Cmd+Opt+U)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'u' || e.key === 'U')) {
        e.preventDefault();
        triggerWarning("🔒 Source view is prohibited.");
        return false;
      }

      // Print / Save (Ctrl+P / Cmd+P, Ctrl+S / Cmd+S)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P' || e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        triggerWarning("🔒 Printing or saving the question paper is disabled.");
        return false;
      }

      // Copy / Cut (Ctrl+C / Cmd+C, Ctrl+X / Cmd+X) inside protected questions
      if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C' || e.key === 'x' || e.key === 'X')) {
        const activeEl = document.activeElement;
        const isInput = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
        if (!isInput) {
          e.preventDefault();
          triggerWarning("🔒 Content copying is disabled.");
          return false;
        }
      }
    };

    // 3. Window Focus Loss / Snipping Tool Detection
    const handleWindowBlur = () => {
      setIsWindowBlurred(true);
      setBlurCount((prev) => {
        const next = prev + 1;
        if (onFocusLost) onFocusLost(next);
        return next;
      });
    };

    const handleWindowFocus = () => {
      setIsWindowBlurred(false);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsWindowBlurred(true);
        setBlurCount((prev) => {
          const next = prev + 1;
          if (onFocusLost) onFocusLost(next);
          return next;
        });
      } else {
        setIsWindowBlurred(false);
      }
    };

    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isActive, triggerWarning, onFocusLost]);

  if (!isActive) {
    return <>{children}</>;
  }

  return (
    <div className="relative w-full h-full select-none" onCopy={(e) => e.preventDefault()}>
      {/* Active Screen Warning Toast */}
      {showWarning && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[99999] bg-red-600 text-white font-medium text-xs sm:text-sm px-4 py-2.5 rounded-lg shadow-xl border border-red-400 flex items-center gap-2 animate-bounce">
          <span className="material-symbols-outlined text-lg">shield_lock</span>
          <span>{warningText}</span>
        </div>
      )}

      {/* Screen Blackout / Blur Shield when Window is Blurred / Snipping Tool Activated */}
      {isWindowBlurred && (
        <div 
          className="fixed inset-0 z-[9999] bg-gray-950/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center select-none cursor-pointer"
          onClick={() => setIsWindowBlurred(false)}
        >
          <div className="max-w-md bg-gray-900 border border-amber-500/40 rounded-xl p-6 shadow-2xl space-y-4">
            <div className="w-14 h-14 bg-amber-500/10 border border-amber-500/30 rounded-full flex items-center justify-center mx-auto text-amber-400">
              <span className="material-symbols-outlined text-3xl">visibility_off</span>
            </div>
            <h3 className="text-white text-lg font-bold">Exam Shield Active</h3>
            <p className="text-gray-300 text-xs leading-relaxed">
              Test questions are concealed because the exam window lost focus (Snipping tool / application switch detected).
            </p>
            {user?.email && (
              <p className="text-gray-400 text-[0.6875rem] font-mono border-t border-gray-800 pt-3">
                Candidate: {user.email} (Switch Count: {blurCount})
              </p>
            )}
            <button
              type="button"
              onClick={() => setIsWindowBlurred(false)}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-gray-950 font-bold text-xs rounded-lg transition-all shadow-md cursor-pointer"
            >
              Click to Resume Test Screen
            </button>
          </div>
        </div>
      )}

      {/* Child Content */}
      {children}
    </div>
  );
}
