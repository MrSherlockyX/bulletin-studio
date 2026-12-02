'use client';

import { useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

export function FieldHint({ text }: { text: string }) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const show = () => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setPos({
      top: Math.max(8, Math.min(window.innerHeight - 120, rect.top - 4)),
      right: window.innerWidth - rect.left + 8,
    });
  };

  return (
    <span className="ml-1 inline-flex items-center align-middle">
      <button
        ref={btnRef}
        type="button"
        tabIndex={-1}
        aria-label={text}
        onMouseEnter={show}
        onMouseLeave={() => setPos(null)}
        onFocus={show}
        onBlur={() => setPos(null)}
        className="text-slate-400 hover:text-blue-600 focus:outline-none"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {pos && (
        <span
          style={{
            position: 'fixed',
            top: pos.top,
            right: pos.right,
          }}
          className="pointer-events-none z-50 w-60 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-normal leading-snug text-white shadow-xl"
        >
          {text}
        </span>
      )}
    </span>
  );
}
