import React from 'react';
import { LogoEmblem } from '../../types/game';

interface TeamLogoSvgProps {
  emblem: LogoEmblem;
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  size?: number;
  className?: string;
  teamId?: string;
}

/**
 * High-personality original geometric motorsport crests (zero third-party trademarked logos).
 * Supports bespoke stylized shapes per emblem and layered bevel metallic sheen.
 */
export const TeamLogoSvg: React.FC<TeamLogoSvgProps> = ({
  emblem,
  primaryColor,
  secondaryColor = '#14171E',
  accentColor = '#F4F5F7',
  size = 40,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`lg_${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={primaryColor} />
          <stop offset="100%" stopColor={secondaryColor} />
        </linearGradient>
        <linearGradient id={`shine_${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {emblem === 'apex' && (
        <g>
          <path d="M32 4L58 52L46 58L32 32L18 58L6 52Z" fill={`url(#lg_${uid})`} stroke={accentColor} strokeOpacity="0.25" strokeWidth="1.5" />
          <path d="M32 14L47 46L39 46L32 30L25 46L17 46Z" fill={accentColor} />
          <path d="M12 50L52 50L48 56L16 56Z" fill={primaryColor} />
          <path d="M32 4L58 52L46 52L32 24Z" fill={`url(#shine_${uid})`} />
        </g>
      )}

      {emblem === 'shield' && (
        <g>
          <path d="M10 8H54V30C54 46 32 58 32 58C32 58 10 46 10 30V8Z" fill={`url(#lg_${uid})`} stroke={accentColor} strokeOpacity="0.35" strokeWidth="2" />
          <path d="M16 14H48V29C48 41 32 50 32 50C32 50 16 41 16 29V14Z" fill="#0B0D10" fillOpacity="0.55" />
          <path d="M20 20H44L32 44L20 20Z" fill={primaryColor} />
          <path d="M29 20H35L32 36Z" fill={accentColor} />
          <rect x="10" y="8" width="44" height="5" fill={accentColor} fillOpacity="0.9" />
        </g>
      )}

      {emblem === 'bolt' && (
        <g>
          <path d="M14 6H54L46 58H6Z" fill={`url(#lg_${uid})`} stroke={accentColor} strokeOpacity="0.2" strokeWidth="1.5" />
          <path d="M38 10L16 36H30L24 54L48 26H34Z" fill={accentColor} />
          <path d="M38 10L26 32H34L28 48" stroke={primaryColor} strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      )}

      {emblem === 'wing' && (
        <g>
          <path d="M4 18L60 12L52 28L12 32Z" fill={`url(#lg_${uid})`} />
          <path d="M10 36L56 30L48 42L18 46Z" fill={primaryColor} />
          <path d="M20 48L46 45L40 54L24 56Z" fill={accentColor} />
          <path d="M6 19L58 13L54 20L10 24Z" fill={`url(#shine_${uid})`} />
        </g>
      )}

      {emblem === 'crest' && (
        <g>
          <circle cx="32" cy="32" r="27" fill={`url(#lg_${uid})`} stroke={accentColor} strokeOpacity="0.35" strokeWidth="2" />
          <circle cx="32" cy="32" r="21" fill="#0B0D10" fillOpacity="0.5" stroke={accentColor} strokeOpacity="0.25" strokeWidth="1" strokeDasharray="3 3" />
          <path d="M32 10L42 32L32 54L22 32Z" fill={primaryColor} />
          <path d="M12 32L32 22L52 32L32 42Z" fill={accentColor} fillOpacity="0.85" />
          <circle cx="32" cy="32" r="5" fill="#0B0D10" />
        </g>
      )}

      {emblem === 'hexagon' && (
        <g>
          <polygon points="32,4 56,18 56,46 32,60 8,46 8,18" fill={`url(#lg_${uid})`} stroke={accentColor} strokeOpacity="0.3" strokeWidth="1.8" />
          <polygon points="32,12 49,22 49,42 32,52 15,42 15,22" fill="#0B0D10" fillOpacity="0.6" />
          <path d="M20 22L44 22L38 32L44 42L20 42L26 32Z" fill={primaryColor} />
          <circle cx="32" cy="32" r="5.5" fill={accentColor} />
        </g>
      )}
    </svg>
  );
};
