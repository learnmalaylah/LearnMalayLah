/**
 * Original Articulated Cartoon Rimau (Malayan Tiger Mascot) SVG Rig.
 *
 * Designed specifically for LearnMalayLah's 5-second promotional cartoons with
 * independently rigged body parts:
 *  - Tail, back leg, front leg, torso, batik neckerchief tails, back arm, front arm,
 *    head, ears, expressive eyebrows/eyes/mouth, and optional explorer backpack.
 *
 * Supports true cartoon motion: running stride cycles, anticipation crouch,
 * squash-and-stretch jump & landing, nervous-to-confident transformation, and cheering.
 */

export type RimauCartoonPose =
  | 'sprint'
  | 'jump-catch'
  | 'travel-jog'
  | 'shy'
  | 'speaking'
  | 'confident'
  | 'crouch'
  | 'leap-cheer'
  | 'celebrate';

export type RimauCartoonExpression =
  | 'focused'
  | 'excited'
  | 'nervous'
  | 'happy'
  | 'proud'
  | 'celebrating';

interface ArticulatedRimauProps {
  pose: RimauCartoonPose;
  expression: RimauCartoonExpression;
  withBackpack?: boolean;
  facing?: 'right' | 'left';
  className?: string;
}

export function ArticulatedRimau({
  pose,
  expression,
  withBackpack = false,
  facing = 'right',
  className = '',
}: ArticulatedRimauProps) {
  const isNervous = expression === 'nervous';
  const isCelebrating = expression === 'celebrating' || expression === 'excited';
  const isProud = expression === 'proud' || expression === 'happy';

  return (
    <svg
      viewBox="0 0 220 230"
      className={`rimau-cartoon rimau-pose--${pose} rimau-expr--${expression} ${
        facing === 'left' ? 'rimau-facing--left' : ''
      } ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rimauFurGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="rimauScarfGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <radialGradient id="rimauBellyGrad" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="100%" stopColor="#FDE68A" />
        </radialGradient>
      </defs>

      {/* Dynamic ground shadow (scales inversely during jumps) */}
      <ellipse className="rimau-part rimau-shadow" cx="110" cy="212" rx="54" ry="11" fill="rgba(15, 23, 42, 0.34)" />

      {/* Main squash-and-stretch character root */}
      <g className="rimau-part rimau-root">
        {/* Articulated Striped Tail */}
        <g className="rimau-part rimau-tail">
          <path
            d="M 74 156 C 42 152, 24 128, 30 100 C 33 88, 44 84, 50 92 C 54 98, 46 112, 52 126 C 58 138, 68 142, 78 144 Z"
            fill="url(#rimauFurGrad)"
            stroke="#451A03"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M 35 122 L 48 120 M 32 106 L 46 108 M 47 137 L 58 131" stroke="#29150A" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="40" cy="91" r="6" fill="#29150A" />
        </g>

        {/* Optional Explorer Backpack (Discover Malaysia) */}
        {withBackpack && (
          <g className="rimau-part rimau-backpack">
            <rect x="64" y="116" width="28" height="40" rx="11" fill="#DC2626" stroke="#451A03" strokeWidth="3" />
            <rect x="68" y="124" width="18" height="14" rx="5" fill="#FACC15" stroke="#451A03" strokeWidth="2" />
            <path d="M 70 116 C 72 108, 86 108, 88 116" fill="none" stroke="#991B1B" strokeWidth="3.5" />
          </g>
        )}

        {/* Back Leg */}
        <g className="rimau-part rimau-leg-back">
          <path
            d="M 92 166 L 86 196 C 84 205, 92 210, 102 208 C 110 206, 112 199, 110 192 L 108 166 Z"
            fill="#D97706"
            stroke="#451A03"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <ellipse cx="97" cy="204" rx="12" ry="7" fill="#FFFBEB" stroke="#451A03" strokeWidth="2.5" />
        </g>

        {/* Back Arm */}
        <g className="rimau-part rimau-arm-back">
          <path
            d="M 134 128 C 154 124, 168 112, 174 96 C 178 86, 166 78, 158 86 C 150 96, 140 108, 128 112 Z"
            fill="#EA8A1A"
            stroke="#451A03"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="167" cy="89" r="10" fill="#FFFBEB" stroke="#451A03" strokeWidth="2.5" />
        </g>

        {/* Torso */}
        <g className="rimau-part rimau-torso">
          <ellipse cx="110" cy="144" rx="34" ry="36" fill="url(#rimauFurGrad)" stroke="#451A03" strokeWidth="3" />
          <ellipse cx="114" cy="148" rx="20" ry="24" fill="url(#rimauBellyGrad)" />
          {/* Side torso stripes */}
          <path d="M 79 138 L 91 141 M 78 150 L 90 151 M 131 141 L 142 138 M 132 152 L 142 150" stroke="#29150A" strokeWidth="3.5" strokeLinecap="round" />

          {/* Fluttering Jungle-Green Malaysian Batik Neckerchief */}
          <g className="rimau-part rimau-scarf-tail">
            <path
              d="M 86 116 C 66 122, 54 134, 48 144 C 60 144, 74 138, 88 128 Z"
              fill="#047857"
              stroke="#022C22"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="67" cy="133" r="2.2" fill="#FDE047" />
          </g>
          <path
            d="M 82 112 Q 110 128 138 112 L 134 128 Q 110 142 86 128 Z"
            fill="url(#rimauScarfGrad)"
            stroke="#022C22"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Batik golden motif dots */}
          <path d="M 98 124 L 110 129 L 122 124" fill="none" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="110" cy="123" r="2.5" fill="#FDE047" />
        </g>

        {/* Front Leg */}
        <g className="rimau-part rimau-leg-front">
          <path
            d="M 114 166 L 118 196 C 120 205, 130 210, 140 207 C 146 204, 146 196, 141 190 L 132 164 Z"
            fill="url(#rimauFurGrad)"
            stroke="#451A03"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <ellipse cx="131" cy="204" rx="13" ry="7.5" fill="#FFFBEB" stroke="#451A03" strokeWidth="2.5" />
        </g>

        {/* Front Arm */}
        <g className="rimau-part rimau-arm-front">
          <path
            d="M 88 128 C 68 128, 54 114, 48 98 C 44 88, 56 80, 64 88 C 72 98, 80 108, 94 114 Z"
            fill="url(#rimauFurGrad)"
            stroke="#451A03"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="55" cy="91" r="10.5" fill="#FFFBEB" stroke="#451A03" strokeWidth="2.5" />
        </g>

        {/* Articulated Expressive Head */}
        <g className="rimau-part rimau-head">
          {/* Left & Right Ears */}
          <g className="rimau-part rimau-ear-left">
            <circle cx="72" cy="48" r="16" fill="url(#rimauFurGrad)" stroke="#451A03" strokeWidth="3" />
            <circle cx="73" cy="50" r="8" fill="#FDE68A" />
          </g>
          <g className="rimau-part rimau-ear-right">
            <circle cx="148" cy="48" r="16" fill="url(#rimauFurGrad)" stroke="#451A03" strokeWidth="3" />
            <circle cx="147" cy="50" r="8" fill="#FDE68A" />
          </g>

          {/* Bunga Raya (Malaysian Hibiscus) tucked behind right ear */}
          <g transform="translate(154 44) scale(0.75)">
            <circle cx="0" cy="-10" r="8" fill="#F43F5E" />
            <circle cx="9" cy="-3" r="8" fill="#F43F5E" />
            <circle cx="6" cy="8" r="8" fill="#F43F5E" />
            <circle cx="-6" cy="8" r="8" fill="#F43F5E" />
            <circle cx="-9" cy="-3" r="8" fill="#F43F5E" />
            <circle cx="0" cy="0" r="4.5" fill="#FACC15" />
          </g>

          {/* Head shape with cute tiger cheek tufts */}
          <path
            d="M 60 80 C 58 46, 82 32, 110 32 C 138 32, 162 46, 160 80 C 166 86, 162 96, 154 98 C 146 114, 130 120, 110 120 C 90 120, 74 114, 66 98 C 58 96, 54 86, 60 80 Z"
            fill="url(#rimauFurGrad)"
            stroke="#451A03"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          {/* Forehead & Cheek Tiger Stripes */}
          <path
            d="M 101 35 L 105 51 M 110 33 L 110 53 M 119 35 L 115 51 M 63 75 L 77 77 M 63 85 L 76 85 M 157 75 L 143 77 M 157 85 L 144 85"
            stroke="#29150A"
            strokeWidth="3.6"
            strokeLinecap="round"
          />

          {/* Cream Muzzle & Chin */}
          <ellipse cx="110" cy="96" rx="28" ry="20" fill="#FFFBEB" />

          {/* Cheek Blush */}
          <ellipse cx="78" cy="91" rx="8" ry="4.5" fill="#FB7185" opacity={isCelebrating || isProud ? 0.45 : 0.25} />
          <ellipse cx="142" cy="91" rx="8" ry="4.5" fill="#FB7185" opacity={isCelebrating || isProud ? 0.45 : 0.25} />

          {/* Eyebrows */}
          {isNervous ? (
            <>
              <path d="M 80 62 Q 90 58 98 55" stroke="#451A03" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M 140 62 Q 130 58 122 55" stroke="#451A03" strokeWidth="3" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <path d="M 80 57 Q 90 51 99 56" stroke="#451A03" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M 121 56 Q 130 51 140 57" stroke="#451A03" strokeWidth="3" strokeLinecap="round" fill="none" />
            </>
          )}

          {/* Expressive Eyes */}
          <g className="rimau-part rimau-eyes">
            {isCelebrating ? (
              <>
                <path d="M 81 74 Q 90 63 99 74" stroke="#29150A" strokeWidth="4" strokeLinecap="round" fill="none" />
                <path d="M 121 74 Q 130 63 139 74" stroke="#29150A" strokeWidth="4" strokeLinecap="round" fill="none" />
              </>
            ) : (
              <>
                <ellipse cx="90" cy="73" rx="8.5" ry={isNervous ? 9.5 : 9} fill="#29150A" />
                <circle cx="93" cy="69" r="3" fill="#FFFFFF" />
                <circle cx="87" cy="76" r="1.4" fill="#FFFFFF" />

                <ellipse cx="130" cy="73" rx="8.5" ry={isNervous ? 9.5 : 9} fill="#29150A" />
                <circle cx="133" cy="69" r="3" fill="#FFFFFF" />
                <circle cx="127" cy="76" r="1.4" fill="#FFFFFF" />
              </>
            )}
          </g>

          {/* Cute Pink-Brown Tiger Nose */}
          <path d="M 103 85 Q 110 81 117 85 L 110 92 Z" fill="#B91C1C" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />

          {/* Expressive Mouth */}
          <g className="rimau-part rimau-mouth">
            {isNervous ? (
              <path d="M 101 101 Q 106 97 110 101 Q 114 105 119 101" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            ) : isCelebrating ? (
              <>
                <path d="M 96 95 Q 110 116 124 95 Z" fill="#991B1B" stroke="#451A03" strokeWidth="2.6" strokeLinejoin="round" />
                <ellipse cx="110" cy="105" rx="7" ry="4" fill="#FB7185" />
              </>
            ) : pose === 'speaking' ? (
              <>
                <ellipse cx="110" cy="102" rx="8" ry="6.5" fill="#991B1B" stroke="#451A03" strokeWidth="2.5" />
                <ellipse cx="110" cy="105" rx="4.5" ry="2.5" fill="#FB7185" />
              </>
            ) : (
              <path d="M 97 96 Q 104 105 110 98 Q 116 105 123 96" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            )}
          </g>

          {/* Shy cartoon sweat drop when nervous */}
          {isNervous && (
            <path
              className="rimau-sweat-drop"
              d="M 152 60 C 152 60, 159 71, 159 75 C 159 79, 156 82, 152 82 C 148 82, 145 79, 145 75 C 145 71, 152 60, 152 60 Z"
              fill="#38BDF8"
              stroke="#0369A1"
              strokeWidth="2"
            />
          )}
        </g>
      </g>
    </svg>
  );
}
