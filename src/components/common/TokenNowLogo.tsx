import React from 'react';

interface TokenNowLogoProps {
  variant?: 'full' | 'compact' | 'mark' | 'icon' | 'stacked';
  theme?: 'light' | 'dark' | 'white';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero';
  showSlogan?: boolean;
  className?: string;
  id?: string;
}

/**
 * TokenNow Official Brand Logo
 * Exact vector replication of the official brand logo:
 * - Rounded royal-blue ticket with 4 circular scalloped notches
 * - 3 speed motion lines on the left
 * - Vibrant red lowercase 't' with crisp thick white outline
 * - "TokenNow" typography (Dark Navy + Royal Blue)
 * - "BOOK FAST. | TRACK LIVE." brand tagline
 */
export const TokenNowLogo: React.FC<TokenNowLogoProps> = ({
  variant = 'compact',
  theme = 'light',
  size = 'md',
  showSlogan = false,
  className = '',
  id
}) => {
  // Dimension mapping for the Mark Icon
  const markSizeMap = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
    hero: 'w-24 h-24 sm:w-32 sm:h-32'
  };

  // Text scale mapping
  const textScaleMap = {
    xs: 'text-sm',
    sm: 'text-base',
    md: 'text-xl sm:text-2xl',
    lg: 'text-2xl sm:text-3xl',
    xl: 'text-3xl sm:text-4xl',
    hero: 'text-4xl sm:text-5xl lg:text-6xl'
  };

  const sloganScaleMap = {
    xs: 'text-[6.5px]',
    sm: 'text-[8px]',
    md: 'text-[10px] tracking-widest',
    lg: 'text-xs tracking-[0.2em]',
    xl: 'text-sm tracking-[0.22em]',
    hero: 'text-sm sm:text-base tracking-[0.25em]'
  };

  const isDarkBg = theme === 'dark' || theme === 'white';

  // The Exact Official TokenNow Icon Mark (Vector)
  const renderMark = () => (
    <div className={`relative shrink-0 flex items-center justify-center ${markSizeMap[size]}`}>
      <svg
        viewBox="0 0 500 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-xs transition-transform duration-200 select-none"
      >
        <defs>
          {/* Main Royal Blue Ticket Gradient */}
          <linearGradient id="tnTicketGradient" x1="140" y1="50" x2="460" y2="370" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E44FF" />
            <stop offset="60%" stopColor="#1638F0" />
            <stop offset="100%" stopColor="#0B20D0" />
          </linearGradient>

          {/* Speed line gradient */}
          <linearGradient id="tnSpeedGradient" x1="60" y1="210" x2="160" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0066FF" />
            <stop offset="100%" stopColor="#1E44FF" />
          </linearGradient>
        </defs>

        {/* 3 Speed Motion Streaks (Left) - Perfectly separated with negative space */}
        {/* Top line */}
        <rect x="105" y="148" width="60" height="18" rx="9" fill="url(#tnSpeedGradient)" />
        {/* Middle line (Longest, centered with ticket & left notch) */}
        <rect x="70" y="191" width="95" height="18" rx="9" fill="url(#tnSpeedGradient)" />
        {/* Bottom line */}
        <rect x="110" y="234" width="55" height="18" rx="9" fill="url(#tnSpeedGradient)" />

        {/* Main Royal Blue Ticket with 4 Scalloped Circular Cutout Notches */}
        <path
          d="
            M 245 65
            L 292 65
            A 28 28 0 0 1 348 65
            L 395 65
            A 48 48 0 0 1 455 113
            L 455 172
            A 28 28 0 0 1 455 228
            L 455 287
            A 48 48 0 0 1 395 335
            L 348 335
            A 28 28 0 0 1 292 335
            L 245 335
            A 48 48 0 0 1 185 287
            L 185 228
            A 28 28 0 0 1 185 172
            L 185 113
            A 48 48 0 0 1 245 65
            Z
          "
          fill="url(#tnTicketGradient)"
        />

        {/* Thick White Outline Silhouette for the Red 't' */}
        <path
          d="
            M 320 125
            C 334 125 344 135 344 148
            V 178
            H 372
            C 384 178 393 187 393 198
            C 393 209 384 218 372 218
            H 344
            V 252
            C 344 266 352 273 365 273
            C 372 273 379 271 384 267
            C 394 260 406 267 406 279
            C 406 291 391 303 365 303
            C 328 303 302 284 302 246
            V 218
            H 275
            C 263 218 254 209 254 198
            C 254 187 263 178 275 178
            H 302
            V 148
            C 302 135 312 125 320 125
            Z
          "
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="16"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Central Vivid Red Lowercase 't' */}
        <path
          d="
            M 320 125
            C 334 125 344 135 344 148
            V 178
            H 372
            C 384 178 393 187 393 198
            C 393 209 384 218 372 218
            H 344
            V 252
            C 344 266 352 273 365 273
            C 372 273 379 271 384 267
            C 394 260 406 267 406 279
            C 406 291 391 303 365 303
            C 328 303 302 284 302 246
            V 218
            H 275
            C 263 218 254 209 254 198
            C 254 187 263 178 275 178
            H 302
            V 148
            C 302 135 312 125 320 125
            Z
          "
          fill="#FF001A"
        />
      </svg>
    </div>
  );

  if (variant === 'mark' || variant === 'icon') {
    return <div id={id} className={`inline-flex items-center ${className}`}>{renderMark()}</div>;
  }

  if (variant === 'stacked') {
    return (
      <div id={id} className={`flex flex-col items-center gap-2 select-none ${className}`}>
        {renderMark()}
        <div className="flex flex-col items-center">
          <div className={`font-black tracking-tight leading-none ${textScaleMap[size]} text-center`}>
            <span className={isDarkBg ? 'text-white' : 'text-[#0B132B]'}>Token</span>
            <span className="text-[#143DFE]">Now</span>
          </div>
          {(showSlogan || true) && (
            <div className="flex items-center justify-center gap-2 mt-2 whitespace-nowrap">
              <span className="h-[1.5px] w-5 sm:w-7 bg-[#143DFE]" />
              <span className={`font-extrabold uppercase tracking-widest ${sloganScaleMap[size]} ${isDarkBg ? 'text-blue-300' : 'text-[#143DFE]'}`}>
                BOOK FAST. <span className="font-black text-[#143DFE]">|</span> TRACK LIVE.
              </span>
              <span className="h-[1.5px] w-5 sm:w-7 bg-[#143DFE]" />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div id={id} className={`inline-flex items-center gap-2.5 sm:gap-3 select-none ${className}`}>
      {renderMark()}

      <div className="flex flex-col">
        {/* TokenNow Text */}
        <div className={`font-black tracking-tight leading-none ${textScaleMap[size]}`}>
          <span className={isDarkBg ? 'text-white' : 'text-[#0B132B]'}>Token</span>
          <span className="text-[#143DFE]">Now</span>
        </div>

        {/* Optional Slogan / Subtitle */}
        {(showSlogan || variant === 'full') && (
          <div className="flex items-center gap-1.5 mt-1.5 whitespace-nowrap">
            <span className="h-[1.5px] w-3.5 bg-[#143DFE]" />
            <span className={`font-extrabold uppercase tracking-wider ${sloganScaleMap[size]} ${isDarkBg ? 'text-blue-300' : 'text-[#143DFE]'}`}>
              BOOK FAST. <span className="font-black text-[#143DFE]">|</span> TRACK LIVE.
            </span>
            <span className="h-[1.5px] w-3.5 bg-[#143DFE]" />
          </div>
        )}
      </div>
    </div>
  );
};
