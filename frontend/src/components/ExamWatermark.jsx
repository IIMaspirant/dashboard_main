import React from 'react';

/**
 * ExamWatermark Component
 * Renders a dynamic, tamper-evident, semi-transparent diagonal watermark across protected exam & test screens.
 * Displays candidate's verified identity, email, session timestamp, and portal origin.
 * 
 * If a screenshot or camera photo is captured, the candidate's identity is indelibly stamped across every question.
 */
export default function ExamWatermark({ user, customText }) {
  const identifier = user?.email || user?.name || user?.uid || 'MBA Aspirant';
  const displayName = user?.name || user?.displayName || 'Candidate';
  const timestamp = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  
  const watermarkLabel = customText || `${displayName} • ${identifier} • ${timestamp} • iimaspirant.in`;

  // Create an SVG data URL with repeating rotated text for crisp GPU-rendered tiling
  const svgString = encodeURIComponent(`
    <svg xmlns='http://www.w3.org/2000/svg' width='380' height='220' viewBox='0 0 380 220'>
      <text 
        x='20' 
        y='140' 
        fill='rgba(100, 116, 139, 0.08)' 
        font-size='11.5' 
        font-family='monospace, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto' 
        font-weight='600' 
        letter-spacing='0.5' 
        transform='rotate(-24 190 110)'
      >
        ${watermarkLabel.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}
      </text>
    </svg>
  `);

  return (
    <div 
      className="fixed inset-0 pointer-events-none select-none z-[9998] overflow-hidden"
      aria-hidden="true"
      style={{
        backgroundImage: `url("data:image/svg+xml,${svgString}")`,
        backgroundRepeat: 'repeat',
        backgroundPosition: 'center center'
      }}
    />
  );
}
