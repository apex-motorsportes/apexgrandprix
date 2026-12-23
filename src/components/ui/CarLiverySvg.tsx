import { TeamLivery } from '../../types/game';

interface CarLiverySvgProps {
  livery: TeamLivery;
  shortName?: string;
  number?: number;
  className?: string;
}

export function CarLiverySvg({ livery, shortName = 'APX', number = 1, className = '' }: CarLiverySvgProps) {
  const gradId = `lg_${shortName}_${number}_${livery.primaryColor.replace('#', '')}`;
  const fwColor = livery.frontWingStyle === 'contrast' ? livery.secondaryColor : livery.primaryColor;
  const fwEndColor = livery.frontWingStyle === 'classic' ? '#181A1F' : livery.accentColor;
  const rwColor = livery.rearWingStyle === 'primary_solid' ? livery.primaryColor : livery.rearWingStyle === 'accent_band' ? livery.accentColor : '#181A1F';

  return (
    <svg viewBox="0 0 640 180" className={`w-full h-auto ${className}`} role="img" aria-label={`Carro ${shortName}`}>
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={livery.primaryColor} />
          <stop offset="55%" stopColor={livery.useGradient ? livery.gradientColor || livery.secondaryColor : livery.primaryColor} />
          <stop offset="100%" stopColor={livery.useGradient ? livery.secondaryColor : livery.primaryColor} />
        </linearGradient>
      </defs>

      {/* Subtle shadow */}
      <ellipse cx="320" cy="150" rx="285" ry="12" fill="rgba(0,0,0,0.45)" />

      {/* Floor */}
      <rect x="92" y="114" width="440" height="10" rx="3" fill="#181A1F" />

      {/* Rear wing */}
      <path d="M58,56 L108,56 L112,118 L72,118 Z" fill={rwColor} stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />
      <rect x="52" y="48" width="60" height="8" rx="2" fill={livery.rearWingStyle === 'accent_band' ? livery.accentColor : '#27272A'} />

      {/* Engine cover & shark fin */}
      <path
        d="M112,114 L124,68 L224,52 L286,74 L350,74 L415,92 L538,104 L548,116 L112,116 Z"
        fill={`url(#${gradId})`}
        stroke="rgba(255,255,255,0.15)"
        strokeWidth="1.2"
      />

      {/* Pattern overlays */}
      {livery.pattern === 'stripes' && (
        <path d="M124,96 L530,108 L530,115 L120,108 Z" fill={livery.secondaryColor} />
      )}
      {livery.pattern === 'chevron' && (
        <path d="M220,114 L290,74 L330,74 L260,114 Z" fill={livery.secondaryColor} />
      )}
      {livery.pattern === 'split' && (
        <path d="M112,116 L118,92 L415,92 L548,116 Z" fill={livery.secondaryColor} />
      )}
      {livery.pattern === 'wedge' && (
        <path d="M112,116 L124,68 L265,68 L215,116 Z" fill={livery.secondaryColor} />
      )}
      {livery.pattern === 'wings' && (
        <path d="M180,82 L360,96 L355,104 L175,92 Z" fill={livery.accentColor} />
      )}
      {livery.pattern === 'gradient_flow' && (
        <path d="M125,106 Q280,68 480,108" stroke={livery.accentColor} strokeWidth="5" fill="none" />
      )}

      {/* Accent pinstripe */}
      <path d="M122,94 L425,102" stroke={livery.accentColor} strokeWidth="3.5" />

      {/* Titanium Halo */}
      <path d="M286,74 Q326,56 364,82" stroke="#A1A1AA" strokeWidth="5" fill="none" strokeLinecap="round" />

      {/* Helmet */}
      <circle cx="305" cy="72" r="10" fill={livery.accentColor} />

      {/* Front wing */}
      <path d="M518,108 L586,102 L588,120 L516,120 Z" fill={fwColor} />
      <rect x="574" y="96" width="16" height="24" rx="2" fill={fwEndColor} />

      {/* Sponsor text & number */}
      <text x="275" y="106" textAnchor="middle" fill="rgba(255,255,255,0.9)" fontSize="13" fontWeight="800" fontFamily="monospace">
        {(livery.sponsorPanelText || shortName).toUpperCase().slice(0, 12)}
      </text>
      {livery.numberPlacement !== 'minimal_nose' && (
        <text x="415" y="107" textAnchor="middle" fill={livery.accentColor} fontSize="14" fontWeight="900" fontFamily="monospace">
          {number}
        </text>
      )}

      {/* Rear wheel */}
      <g>
        <circle cx="156" cy="116" r="32" fill="#181A1F" stroke="#3F3F46" strokeWidth="2" />
        <circle cx="156" cy="116" r="18" fill="#27272A" stroke={livery.accentColor} strokeWidth="2" />
        <circle cx="156" cy="116" r="5" fill="#A1A1AA" />
      </g>

      {/* Front wheel */}
      <g>
        <circle cx="486" cy="118" r="29" fill="#181A1F" stroke="#3F3F46" strokeWidth="2" />
        <circle cx="486" cy="118" r="16" fill="#27272A" stroke={livery.accentColor} strokeWidth="2" />
        <circle cx="486" cy="118" r="4.5" fill="#A1A1AA" />
      </g>
    </svg>
  );
}
