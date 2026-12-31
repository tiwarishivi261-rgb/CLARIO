import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { BACKDROP_IMAGE_URL, LOGO_IMAGE_URL } from './PastelDecor';

interface BrandRevealProps {
  onComplete: () => void;
}

/**
 * Refined opening reveal showing CLARIO & "Clarity before commitment."
 * Smoothly transitions into the workspace or responds immediately to click.
 */
export function BrandReveal({ onComplete }: BrandRevealProps) {
  const [exiting, setExiting] = useState(false);

  const triggerExit = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(onComplete, 360);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setExiting(true);
      window.setTimeout(onComplete, 360);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      role="dialog"
      aria-label="Welcome to CLARIO"
      onClick={triggerExit}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6 text-center ${
        exiting ? 'animate-clario-reveal-out pointer-events-none' : ''
      }`}
      style={{
        background:
          'linear-gradient(145deg, #FFF9FC 0%, #F9EFF8 45%, #EFE6FC 100%)',
      }}
    >
      <img
        src={BACKDROP_IMAGE_URL}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
      />

      <div className="relative z-10 flex max-w-xl flex-col items-center">
        <div className="relative mb-6">
          <div className="animate-clario-float flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border border-[#E5D6F8] bg-white shadow-[0_18px_42px_-18px_rgba(141,92,200,0.45)]">
            <img
              src={LOGO_IMAGE_URL}
              alt="CLARIO mark"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <Sparkles
            className="animate-clario-sparkle absolute -right-3 -top-2 h-6 w-6 text-[#D95F9B]"
            strokeWidth={1.6}
          />
          <Sparkles
            className="animate-clario-sparkle absolute -bottom-2 -left-3 h-4 w-4 text-[#9B6BD6]"
            strokeWidth={1.8}
          />
        </div>

        <h1 className="animate-clario-fade-up font-display text-5xl font-semibold tracking-[0.06em] text-[#291838] sm:text-6xl">
          CLARIO
        </h1>

        <p
          className="animate-clario-fade-up mt-3 text-lg font-medium text-[#6C4A88] sm:text-xl"
          style={{ animationDelay: '90ms' }}
        >
          Clarity before commitment.
        </p>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            triggerExit();
          }}
          className="animate-clario-fade-up mt-8 inline-flex items-center gap-2 rounded-full border border-[#DEC8F6] bg-white/85 px-6 py-2.5 text-sm font-medium text-[#5B367B] shadow-sm transition hover:bg-white"
          style={{ animationDelay: '180ms' }}
        >
          <span>Open Workspace</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
