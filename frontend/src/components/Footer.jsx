import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white dark:bg-[#121212] border-t-2 border-black dark:border-white/20 py-12 px-6 md:px-12 text-center text-xs space-y-6 text-black dark:text-gray-200 transition-colors">
      <div className="max-w-[75rem] mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
        
        {/* Branding Logo */}
        <div className="flex items-center">
          <img 
            src="/logo.png" 
            alt="IIMaspirant.in - Dream Big, Fight Hard" 
            className="h-8 md:h-10 w-auto object-contain block dark:hidden"
          />
          <img 
            src="/logo-dark.png" 
            alt="IIMaspirant.in - Dream Big, Fight Hard" 
            className="h-8 md:h-10 w-auto object-contain hidden dark:block"
          />
        </div>

        {/* Navigation links */}
        <div className="flex flex-wrap justify-center gap-6 font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 text-[0.625rem]">
          <Link to="/privacy" className="hover:text-black dark:hover:text-white transition-colors uppercase">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-black dark:hover:text-white transition-colors uppercase">Terms of Service</Link>
          <a href="mailto:support@iimaspirant.in" className="hover:text-black dark:hover:text-white transition-colors uppercase">Direct Support</a>
        </div>

        {/* Social Media Links */}
        <div className="flex flex-wrap justify-center items-center gap-3 sm:gap-4 font-mono text-gray-500 dark:text-gray-400 text-[0.625rem]">
          <a
            href="https://www.linkedin.com/company/iimaspirant/"
            target="_blank"
            rel="noreferrer"
            aria-label="IIMaspirant on LinkedIn"
            className="hover:text-black dark:hover:text-white transition-colors font-bold uppercase"
          >
            LinkedIn
          </a>
          <span>/</span>
          <a
            href="https://www.youtube.com/@IIMaspirantHQ"
            target="_blank"
            rel="noreferrer"
            aria-label="IIMaspirant on YouTube"
            className="hover:text-black dark:hover:text-white transition-colors font-bold uppercase"
          >
            YouTube
          </a>
          <span>/</span>
          <a
            href="https://www.instagram.com/iimaspirant.in/"
            target="_blank"
            rel="noreferrer"
            aria-label="IIMaspirant on Instagram"
            className="hover:text-black dark:hover:text-white transition-colors font-bold uppercase"
          >
            Instagram
          </a>
        </div>
      </div>

      <div className="max-w-[75rem] mx-auto border-t border-gray-100 dark:border-zinc-800 pt-6 flex flex-col sm:flex-row justify-between items-center text-gray-400 dark:text-zinc-500 text-[0.5625rem] uppercase tracking-wider font-mono">
        <p>&copy; {new Date().getFullYear()} IIMaspirant.in. All rights reserved.</p>
        <p className="flex items-center gap-1.5 mt-2 sm:mt-0">
          <span className="w-2 h-2 rounded-full bg-black dark:bg-white inline-block"></span>
          HTTPS Encrypted • Firebase Auth
        </p>
      </div>
    </footer>
  );
}
