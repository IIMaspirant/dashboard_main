import React, { useState, useEffect, useRef } from 'react';

export default function Calculator({ isOpen, onClose }) {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');
  const memoryRef = useRef(0);
  const shouldResetRef = useRef(false);
  const [position, setPosition] = useState({ x: 120, y: 120 });
  const isDraggingRef = useRef(false);
  const dragRef = useRef(null);
  const offsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDraggingRef.current) return;
      setPosition({
        x: e.clientX - offsetRef.current.x,
        y: e.clientY - offsetRef.current.y,
      });
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleMouseDown = (e) => {
    isDraggingRef.current = true;
    offsetRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
  };

  if (!isOpen) return null;

  const handleDigit = (num) => {
    if (display === '0' || shouldResetRef.current) {
      setDisplay(num);
      shouldResetRef.current = false;
    } else {
      setDisplay(prev => prev + num);
    }
  };

  const handleDecimal = () => {
    if (shouldResetRef.current) {
      setDisplay('0.');
      shouldResetRef.current = false;
      return;
    }
    setDisplay(prev => (prev.includes('.') ? prev : prev + '.'));
  };

  const handleClear = () => {
    setDisplay('0');
    setEquation('');
    shouldResetRef.current = false;
  };

  const handleOp = (op) => {
    setEquation(display + ' ' + op + ' ');
    shouldResetRef.current = true;
  };

  const handleEqual = () => {
    if (!equation) return;
    try {
      const fullEquation = equation + display;
      const cleanEq = fullEquation.replace(/[^-+/*0-9.]/g, '');
      const result = Function('"use strict"; return (' + cleanEq + ')')();
      setDisplay(String(Number(result.toFixed(6))));
      setEquation('');
      shouldResetRef.current = true;
    } catch (e) {
      setDisplay('Error');
    }
  };

  const handleFunc = (type) => {
    const val = parseFloat(display);
    if (isNaN(val)) return;

    if (type === 'sqrt') {
      setDisplay(String(Math.sqrt(val)));
    } else if (type === 'percent') {
      setDisplay(String(val / 100));
    } else if (type === 'recip') {
      setDisplay(String(1 / val));
    } else if (type === 'sign') {
      setDisplay(String(val * -1));
    }
    shouldResetRef.current = true;
  };

  const handleMemory = (type) => {
    const val = parseFloat(display);
    if (type === 'MC') {
      memoryRef.current = 0;
    } else if (type === 'MR') {
      setDisplay(String(memoryRef.current));
      shouldResetRef.current = true;
    } else if (type === 'MS') {
      memoryRef.current = val;
      shouldResetRef.current = true;
    } else if (type === 'M+') {
      memoryRef.current = memoryRef.current + val;
      shouldResetRef.current = true;
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 100,
        width: '260px',
      }}
      className="border-2 border-black dark:border-white/30 bg-white dark:bg-[#181818] select-none shadow-2xl transition-colors"
    >
      {/* Drag Handle Header */}
      <div
        ref={dragRef}
        onMouseDown={handleMouseDown}
        role="region"
        aria-label="Draggable calculator window title bar"
        className="bg-black dark:bg-[#121212] text-white p-3 flex justify-between items-center cursor-move border-b border-black dark:border-white/20"
      >
        <span className="text-xs font-bold uppercase tracking-tighter flex items-center gap-1">
          <span className="material-symbols-outlined text-sm">calculate</span>
          On-Screen Calculator
        </span>
        <button type="button" onClick={onClose} aria-label="Close calculator" className="text-white hover:text-gray-300 font-bold text-xs p-1 cursor-pointer">
          <span className="material-symbols-outlined text-[1.125rem]">close</span>
        </button>
      </div>

      <div className="p-3 bg-white dark:bg-[#181818]">
        {/* Display Screen */}
        <div className="w-full border border-black dark:border-white/20 p-2 text-right font-mono text-lg mb-3 h-12 overflow-hidden flex flex-col justify-end bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white">
          <div className="text-[0.625rem] text-gray-400 dark:text-gray-500 font-sans tracking-wide">
            {equation}
          </div>
          <div className="font-bold">{display}</div>
        </div>

        {/* Buttons Grid */}
        <div className="grid grid-cols-4 gap-1 text-xs">
          <button type="button" onClick={() => handleMemory('MC')} className="border border-black dark:border-white/20 p-1.5 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 active:scale-95 transition-transform bg-surface-low dark:bg-zinc-900 text-black dark:text-white cursor-pointer">MC</button>
          <button type="button" onClick={() => handleMemory('MR')} className="border border-black dark:border-white/20 p-1.5 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 active:scale-95 transition-transform bg-surface-low dark:bg-zinc-900 text-black dark:text-white cursor-pointer">MR</button>
          <button type="button" onClick={() => handleMemory('MS')} className="border border-black dark:border-white/20 p-1.5 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 active:scale-95 transition-transform bg-surface-low dark:bg-zinc-900 text-black dark:text-white cursor-pointer">MS</button>
          <button type="button" onClick={() => handleMemory('M+')} className="border border-black dark:border-white/20 p-1.5 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 active:scale-95 transition-transform bg-surface-low dark:bg-zinc-900 text-black dark:text-white cursor-pointer">M+</button>

          <button type="button" aria-label="Square root" onClick={() => handleFunc('sqrt')} className="border border-black dark:border-white/20 p-1.5 hover:bg-surface-container dark:hover:bg-zinc-800 active:scale-95 transition-transform bg-white dark:bg-zinc-900 text-black dark:text-white cursor-pointer">√</button>
          <button type="button" aria-label="Percent" onClick={() => handleFunc('percent')} className="border border-black dark:border-white/20 p-1.5 hover:bg-surface-container dark:hover:bg-zinc-800 active:scale-95 transition-transform bg-white dark:bg-zinc-900 text-black dark:text-white cursor-pointer">%</button>
          <button type="button" aria-label="Reciprocal" onClick={() => handleFunc('recip')} className="border border-black dark:border-white/20 p-1.5 hover:bg-surface-container dark:hover:bg-zinc-800 active:scale-95 transition-transform bg-white dark:bg-zinc-900 text-black dark:text-white cursor-pointer">1/x</button>
          <button type="button" aria-label="Toggle sign" onClick={() => handleFunc('sign')} className="border border-black dark:border-white/20 p-1.5 hover:bg-surface-container dark:hover:bg-zinc-800 active:scale-95 transition-transform bg-white dark:bg-zinc-900 text-black dark:text-white cursor-pointer">+/-</button>

          <button type="button" onClick={() => handleDigit('7')} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">7</button>
          <button type="button" onClick={() => handleDigit('8')} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">8</button>
          <button type="button" onClick={() => handleDigit('9')} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">9</button>
          <button type="button" aria-label="Divide" onClick={() => handleOp('/')} className="border border-black dark:border-white/20 p-2 hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-container dark:bg-zinc-800 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">/</button>

          <button type="button" onClick={() => handleDigit('4')} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">4</button>
          <button type="button" onClick={() => handleDigit('5')} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">5</button>
          <button type="button" onClick={() => handleDigit('6')} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">6</button>
          <button type="button" aria-label="Multiply" onClick={() => handleOp('*')} className="border border-black dark:border-white/20 p-2 hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-container dark:bg-zinc-800 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">*</button>

          <button type="button" onClick={() => handleDigit('1')} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">1</button>
          <button type="button" onClick={() => handleDigit('2')} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">2</button>
          <button type="button" onClick={() => handleDigit('3')} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">3</button>
          <button type="button" aria-label="Subtract" onClick={() => handleOp('-')} className="border border-black dark:border-white/20 p-2 hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-container dark:bg-zinc-800 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">-</button>

          <button type="button" onClick={() => handleDigit('0')} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">0</button>
          <button type="button" aria-label="Decimal point" onClick={handleDecimal} className="border border-black dark:border-white/20 p-2 font-bold hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-lowest dark:bg-zinc-900 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">.</button>
          <button type="button" aria-label="Clear" onClick={handleClear} className="border border-red-500 dark:border-red-600 p-2 hover:bg-red-200 dark:hover:bg-red-950 bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 active:scale-95 transition-transform cursor-pointer">C</button>
          <button type="button" aria-label="Add" onClick={() => handleOp('+')} className="border border-black dark:border-white/20 p-2 hover:bg-surface-container dark:hover:bg-zinc-800 bg-surface-container dark:bg-zinc-800 text-black dark:text-white active:scale-95 transition-transform cursor-pointer">+</button>
        </div>

        <button
          type="button"
          aria-label="Equals"
          onClick={handleEqual}
          className="w-full mt-2 bg-black dark:bg-white text-white dark:text-black py-2 font-bold tracking-widest hover:opacity-90 active:scale-95 transition-opacity text-xs border border-black dark:border-white/30 cursor-pointer"
        >
          =
        </button>
      </div>
    </div>
  );
}
