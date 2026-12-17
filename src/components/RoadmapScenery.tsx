import type { RoadmapSceneId } from '../engine/roadmapWorlds';

interface RoadmapSceneryProps {
  sceneId: RoadmapSceneId;
  className?: string;
}

/**
 * Original lightweight SVG Malaysian scenery headers for each adventure unit.
 * Zero network requests, scales crisply from 320px phones to desktop, and harmonizes
 * with both light and dark LearnMalayLah themes.
 */
export function RoadmapScenery({ sceneId, className = '' }: RoadmapSceneryProps) {
  switch (sceneId) {
    case 'kl-arrival':
      return (
        <svg
          viewBox="0 0 360 108"
          className={`roadmap-scenery-svg ${className}`}
          aria-hidden="true"
          focusable="false"
        >
          {/* Warm Malaysian morning sun & clouds */}
          <circle cx="304" cy="28" r="17" fill="#FDE68A" opacity="0.9" />
          <circle cx="304" cy="28" r="24" fill="#FDE68A" opacity="0.22" />
          <path
            d="M44 28c0-5 4-9 9-9 2 0 4 1 6 2 2-4 6-6 11-6 7 0 13 5 13 12 4 0 7 3 7 7H44z"
            fill="#FFFFFF"
            opacity="0.24"
          />
          {/* Subtle airplane arriving at KLIA */}
          <path
            d="M118 22l12-3 4-4 3 1-2 4 6 1 2-2 2 1-1 3 1 3-2 1-2-2-6 1 2 4-3 1-4-4-12-3z"
            fill="#FEF3C7"
            opacity="0.88"
          />
          <path
            d="M84 26c10-2 20-3 30-4"
            stroke="#FEF3C7"
            strokeWidth="1.6"
            strokeDasharray="3 4"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Distant tropical hills */}
          <path
            d="M0 92 Q70 60 150 84 T360 76 L360 108 L0 108 Z"
            fill="#073B2B"
            opacity="0.45"
          />

          {/* Iconic Twin Towers silhouette with skybridge */}
          <g fill="#E6FAF2" opacity="0.9">
            {/* Left tower */}
            <rect x="166" y="34" width="14" height="60" rx="2" />
            <rect x="169" y="24" width="8" height="12" rx="1.5" />
            <path d="M173 10 L175.5 25 L170.5 25 Z" />
            {/* Right tower */}
            <rect x="190" y="34" width="14" height="60" rx="2" />
            <rect x="193" y="24" width="8" height="12" rx="1.5" />
            <path d="M197 10 L199.5 25 L194.5 25 Z" />
            {/* Skybridge */}
            <rect x="179" y="54" width="12" height="4" rx="1" fill="#FCD34D" />
            <path d="M180 65 L185 58 L190 65" stroke="#FCD34D" strokeWidth="1.5" fill="none" />
          </g>
          {/* Tower window glints */}
          <g fill="#0F6B4F" opacity="0.45">
            <rect x="170" y="40" width="6" height="2" />
            <rect x="170" y="47" width="6" height="2" />
            <rect x="170" y="62" width="6" height="2" />
            <rect x="194" y="40" width="6" height="2" />
            <rect x="194" y="47" width="6" height="2" />
            <rect x="194" y="62" width="6" height="2" />
          </g>

          {/* Traditional Malaysian kampung house on stilts (left) */}
          <g transform="translate(22 50)">
            {/* Stilts */}
            <rect x="8" y="34" width="3" height="16" fill="#78350F" />
            <rect x="26" y="34" width="3" height="16" fill="#78350F" />
            <rect x="44" y="34" width="3" height="16" fill="#78350F" />
            {/* Timber body */}
            <rect x="6" y="18" width="43" height="18" rx="2" fill="#FDE68A" />
            <rect x="14" y="22" width="9" height="10" rx="1.5" fill="#92400E" />
            <rect x="30" y="22" width="11" height="8" rx="1.5" fill="#0F6B4F" />
            {/* Pitched Malay roof */}
            <path d="M0 20 L27.5 2 L55 20 Z" fill="#C2410C" />
            <path d="M27.5 2 L27.5 -2" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Tropical palm & welcome arch (right) */}
          <g transform="translate(262 46)">
            <path
              d="M36 56 Q34 32 42 18"
              stroke="#78350F"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
            />
            <path d="M42 18 C28 10 18 14 14 22 C24 20 33 21 42 18 Z" fill="#34D399" />
            <path d="M42 18 C52 8 64 11 70 18 C60 18 51 19 42 18 Z" fill="#34D399" />
            <path d="M42 18 C34 4 22 4 17 9 C26 10 34 13 42 18 Z" fill="#6EE7B7" />
            <path d="M42 18 C50 24 62 27 68 32 C58 29 49 25 42 18 Z" fill="#10B981" />
          </g>

          {/* Lush foreground rolling lawn + hibiscus dots */}
          <path
            d="M0 94 Q95 82 185 94 T360 90 L360 108 L0 108 Z"
            fill="#0A4D38"
            opacity="0.72"
          />
          <circle cx="98" cy="96" r="3.5" fill="#FB7185" />
          <circle cx="114" cy="99" r="3" fill="#FCD34D" />
          <circle cx="248" cy="96" r="3.5" fill="#FB7185" />
        </svg>
      );

    case 'mamak-pasar':
      return (
        <svg
          viewBox="0 0 360 108"
          className={`roadmap-scenery-svg ${className}`}
          aria-hidden="true"
          focusable="false"
        >
          {/* Warm pasar malam glowing string lights */}
          <path
            d="M0 16 Q90 36 180 20 T360 22"
            stroke="#FEF3C7"
            strokeWidth="1.6"
            fill="none"
            opacity="0.65"
          />
          {[32, 74, 118, 162, 206, 250, 294, 334].map((x, idx) => (
            <g key={x}>
              <circle
                cx={x}
                cy={idx % 2 === 0 ? 24 : 27}
                r="4.5"
                fill={idx % 3 === 0 ? '#FDE047' : idx % 3 === 1 ? '#FDBA74' : '#FEF08A'}
              />
              <circle
                cx={x}
                cy={idx % 2 === 0 ? 24 : 27}
                r="9"
                fill="#FDE047"
                opacity="0.2"
              />
            </g>
          ))}

          {/* Mamak restaurant awning & stall (left) */}
          <g transform="translate(18 42)">
            <rect x="6" y="20" width="94" height="44" rx="3" fill="#FFFBEB" opacity="0.92" />
            {/* Striped awning */}
            <path d="M0 22 L10 6 L96 6 L106 22 Z" fill="#0F6B4F" />
            <path d="M18 6 L12 22 L28 22 L32 6 Z" fill="#FDE68A" />
            <path d="M46 6 L44 22 L60 22 L60 6 Z" fill="#FDE68A" />
            <path d="M74 6 L76 22 L92 22 L88 6 Z" fill="#FDE68A" />
            {/* Counter & teh tarik cup */}
            <rect x="16" y="36" width="74" height="10" rx="2" fill="#D97706" />
            <rect x="30" y="25" width="10" height="11" rx="2" fill="#B45309" />
            <ellipse cx="35" cy="25" rx="5" ry="2" fill="#FEF3C7" />
            {/* Steaming aroma lines */}
            <path
              d="M33 21 Q31 18 34 15 M38 21 Q36 18 39 15"
              stroke="#FFFFFF"
              strokeWidth="1.4"
              strokeLinecap="round"
              fill="none"
              opacity="0.8"
            />
            {/* Serving plate */}
            <ellipse cx="66" cy="34" rx="12" ry="3.5" fill="#15803D" />
            <circle cx="66" cy="31" r="4" fill="#FEF9C3" />
          </g>

          {/* Heritage shophouse arches (center) */}
          <g transform="translate(148 40)" opacity="0.88">
            <rect x="0" y="14" width="84" height="52" rx="4" fill="#FEF3C7" />
            <rect x="0" y="10" width="84" height="7" rx="2" fill="#9A3412" />
            <path d="M10 66 V40 A10 10 0 0 1 30 40 V66 Z" fill="#7C2D12" />
            <path d="M54 66 V40 A10 10 0 0 1 74 40 V66 Z" fill="#7C2D12" />
            <rect x="14" y="22" width="12" height="10" rx="2" fill="#0F6B4F" />
            <rect x="36" y="22" width="12" height="10" rx="2" fill="#0F6B4F" />
            <rect x="58" y="22" width="12" height="10" rx="2" fill="#0F6B4F" />
          </g>

          {/* Street signpost & Ringgit emblem (right) */}
          <g transform="translate(260 44)">
            <rect x="34" y="14" width="4" height="48" rx="1.5" fill="#FEF3C7" />
            <path d="M10 18 H56 L64 24 L56 30 H10 Z" fill="#0F6B4F" />
            <path d="M62 34 H20 L12 40 L20 46 H62 Z" fill="#FDE047" />
            <circle cx="72" cy="14" r="10" fill="#FCD34D" opacity="0.92" />
            <text
              x="72"
              y="17.5"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="800"
              fill="#78350F"
            >
              RM
            </text>
          </g>

          {/* Evening street pavement */}
          <rect x="0" y="96" width="360" height="12" fill="#451A03" opacity="0.45" />
        </svg>
      );

    case 'kehidupan-my':
      return (
        <svg
          viewBox="0 0 360 108"
          className={`roadmap-scenery-svg ${className}`}
          aria-hidden="true"
          focusable="false"
        >
          {/* Soft morning sky clouds */}
          <ellipse cx="64" cy="22" rx="22" ry="7" fill="#FFFFFF" opacity="0.24" />
          <ellipse cx="292" cy="20" rx="26" ry="8" fill="#FFFFFF" opacity="0.22" />

          {/* Elevated LRT viaduct & sleek Malaysian train */}
          <rect x="0" y="54" width="360" height="5" fill="#E0F2FE" opacity="0.72" />
          <rect x="44" y="59" width="7" height="40" fill="#0C4A6E" opacity="0.55" />
          <rect x="176" y="59" width="7" height="40" fill="#0C4A6E" opacity="0.55" />
          <rect x="308" y="59" width="7" height="40" fill="#0C4A6E" opacity="0.55" />

          {/* LRT train cars */}
          <g transform="translate(86 34)">
            <rect x="0" y="0" width="166" height="20" rx="9" fill="#F8FAFC" />
            <rect x="4" y="13" width="158" height="3.5" rx="1.5" fill="#10B981" />
            <rect x="12" y="4" width="18" height="7" rx="2" fill="#0284C7" />
            <rect x="38" y="4" width="22" height="7" rx="2" fill="#0284C7" />
            <rect x="68" y="4" width="22" height="7" rx="2" fill="#0284C7" />
            <rect x="98" y="4" width="22" height="7" rx="2" fill="#0284C7" />
            <rect x="128" y="4" width="24" height="7" rx="2" fill="#0284C7" />
          </g>

          {/* Malaysian neighbourhood terrace homes (left) */}
          <g transform="translate(18 66)">
            <rect x="4" y="12" width="36" height="26" rx="2" fill="#FEF3C7" />
            <path d="M0 13 L22 0 L44 13 Z" fill="#EA580C" />
            <rect x="11" y="18" width="9" height="9" rx="1.5" fill="#0284C7" />
            <rect x="24" y="21" width="9" height="17" rx="1.5" fill="#92400E" />

            <rect x="46" y="12" width="36" height="26" rx="2" fill="#E0F2FE" />
            <path d="M42 13 L64 0 L86 13 Z" fill="#0F766E" />
            <rect x="53" y="18" width="9" height="9" rx="1.5" fill="#FDE047" />
            <rect x="66" y="21" width="9" height="17" rx="1.5" fill="#78350F" />
          </g>

          {/* Community park trees & pavilion (right) */}
          <g transform="translate(230 62)">
            <rect x="18" y="24" width="5" height="16" fill="#78350F" />
            <circle cx="20.5" cy="18" r="13" fill="#34D399" />
            <circle cx="31" cy="22" r="9" fill="#10B981" />

            {/* Park gazebo */}
            <path d="M54 16 L80 4 L106 16 Z" fill="#FCD34D" />
            <rect x="62" y="16" width="3" height="24" fill="#FEF3C7" />
            <rect x="95" y="16" width="3" height="24" fill="#FEF3C7" />
            <rect x="56" y="34" width="48" height="6" rx="2" fill="#E2E8F0" />
          </g>

          {/* Lush park ground */}
          <path
            d="M0 95 Q110 86 210 96 T360 92 L360 108 L0 108 Z"
            fill="#064E3B"
            opacity="0.65"
          />
        </svg>
      );

    default:
      return (
        <svg
          viewBox="0 0 120 48"
          className={`roadmap-scenery-svg ${className}`}
          aria-hidden="true"
          focusable="false"
        >
          <path d="M0 38 Q40 16 80 30 T120 26 L120 48 L0 48 Z" fill="currentColor" opacity="0.22" />
          <circle cx="96" cy="14" r="7" fill="currentColor" opacity="0.4" />
        </svg>
      );
  }
}

/**
 * Lightweight decorative Malaysian scenery elements tucked into open spaces
 * along the winding adventure trail so each unit feels like a living Malaysian world.
 */
export function RoadmapTrailDecor({ sceneId }: { sceneId: RoadmapSceneId }) {
  if (sceneId === 'kl-arrival') {
    return (
      <div className="trail-decor-layer" aria-hidden="true">
        {/* Tropical palm & hibiscus (top-right pocket) */}
        <svg className="trail-decor-prop prop-top-right" viewBox="0 0 64 64">
          <path d="M36 58 Q34 34 40 20" stroke="#92400E" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M40 20 C26 11 15 16 12 24 C23 22 32 22 40 20 Z" fill="#10B981" />
          <path d="M40 20 C50 10 60 14 63 22 C54 21 47 21 40 20 Z" fill="#059669" />
          <path d="M40 20 C33 6 21 6 17 12 C25 13 33 15 40 20 Z" fill="#34D399" />
          <circle cx="24" cy="54" r="4" fill="#F43F5E" />
          <circle cx="24" cy="54" r="1.4" fill="#FDE047" />
        </svg>

        {/* Traditional timber kampung stilt house (mid-left pocket) */}
        <svg className="trail-decor-prop prop-mid-left" viewBox="0 0 68 56">
          <rect x="16" y="38" width="3" height="12" fill="#78350F" />
          <rect x="33" y="38" width="3" height="12" fill="#78350F" />
          <rect x="49" y="38" width="3" height="12" fill="#78350F" />
          <rect x="13" y="23" width="42" height="16" rx="2" fill="#FDE68A" stroke="#D97706" strokeWidth="1.2" />
          <rect x="20" y="27" width="8" height="9" rx="1.2" fill="#92400E" />
          <rect x="36" y="27" width="11" height="7" rx="1.2" fill="#059669" />
          <path d="M7 25 L34 6 L61 25 Z" fill="#D97706" />
        </svg>

        {/* Malaysian welcome signpost (bottom-right pocket) */}
        <svg className="trail-decor-prop prop-bottom-right" viewBox="0 0 64 56">
          <rect x="30" y="14" width="4" height="36" rx="1.5" fill="#92400E" />
          <path d="M10 16 H48 L56 22 L48 28 H10 Z" fill="#059669" />
          <path d="M52 31 H18 L10 36 L18 41 H52 Z" fill="#F59E0B" />
          <circle cx="20" cy="22" r="2" fill="#FEF08A" />
        </svg>
      </div>
    );
  }

  if (sceneId === 'mamak-pasar') {
    return (
      <div className="trail-decor-layer" aria-hidden="true">
        {/* Glowing pasar malam lanterns (top-right pocket) */}
        <svg className="trail-decor-prop prop-top-right" viewBox="0 0 64 56">
          <path d="M4 12 Q32 24 60 10" stroke="#F59E0B" strokeWidth="2" fill="none" />
          <ellipse cx="18" cy="22" rx="6" ry="8" fill="#EA580C" />
          <ellipse cx="36" cy="25" rx="6" ry="8" fill="#F59E0B" />
          <ellipse cx="52" cy="20" rx="5.5" ry="7.5" fill="#DC2626" />
          <rect x="15" y="13" width="6" height="2" fill="#78350F" />
          <rect x="33" y="16" width="6" height="2" fill="#78350F" />
          <rect x="49" y="11" width="6" height="2" fill="#78350F" />
        </svg>

        {/* Mamak teh tarik counter icon (mid-left pocket) */}
        <svg className="trail-decor-prop prop-mid-left" viewBox="0 0 64 56">
          <rect x="10" y="34" width="44" height="14" rx="3" fill="#EA580C" opacity="0.88" />
          <path d="M22 18 H38 L36 34 H24 Z" fill="#FDE68A" stroke="#B45309" strokeWidth="1.6" />
          <ellipse cx="30" cy="18" rx="8" ry="2.2" fill="#FFFBEB" />
          <path d="M27 13 Q25 9 28 6 M33 13 Q31 9 34 6" stroke="#F59E0B" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </svg>

        {/* Pasar malam RM price tag & tropical leaf (bottom-right pocket) */}
        <svg className="trail-decor-prop prop-bottom-right" viewBox="0 0 64 56">
          <circle cx="34" cy="28" r="16" fill="#F59E0B" opacity="0.9" />
          <circle cx="34" cy="28" r="12" fill="none" stroke="#FEF3C7" strokeWidth="1.6" strokeDasharray="3 2" />
          <text x="34" y="32" textAnchor="middle" fontSize="11" fontWeight="800" fill="#7C2D12">
            RM
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="trail-decor-layer" aria-hidden="true">
      {/* Lush Malaysian park trees (top-right pocket) */}
      <svg className="trail-decor-prop prop-top-right" viewBox="0 0 64 60">
        <rect x="29" y="34" width="5" height="18" fill="#78350F" />
        <circle cx="31.5" cy="24" r="14" fill="#0D9488" />
        <circle cx="43" cy="29" r="9.5" fill="#10B981" />
        <circle cx="20" cy="30" r="8.5" fill="#34D399" />
      </svg>

      {/* Cozy neighbourhood home (mid-left pocket) */}
      <svg className="trail-decor-prop prop-mid-left" viewBox="0 0 64 56">
        <rect x="12" y="24" width="40" height="24" rx="2.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.4" />
        <path d="M6 25 L32 8 L58 25 Z" fill="#0284C7" />
        <rect x="19" y="30" width="9" height="8" rx="1.4" fill="#FDE047" />
        <rect x="34" y="31" width="10" height="17" rx="1.4" fill="#0D9488" />
      </svg>

      {/* Urban LRT station signpost (bottom-right pocket) */}
      <svg className="trail-decor-prop prop-bottom-right" viewBox="0 0 64 56">
        <rect x="30" y="26" width="4" height="24" fill="#0369A1" />
        <rect x="12" y="10" width="40" height="18" rx="5" fill="#0284C7" />
        <text x="32" y="22.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#FFFFFF">
          LRT
        </text>
      </svg>
    </div>
  );
}

