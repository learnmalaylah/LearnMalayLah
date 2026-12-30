import { Flame, Heart, Mic, Sparkles, Star, Volume2 } from 'lucide-react';
import { ArticulatedRimau, type RimauCartoonExpression, type RimauCartoonPose } from './ArticulatedRimau';
import type { HouseTestAdCreative } from './houseTestAds';

interface HouseAdStageProps {
  creative: HouseTestAdCreative;
  beat: 1 | 2 | 3;
  elapsedMs: number;
  progressPct: number;
  rewardHearts: number;
  reducedMotion: boolean;
  muted: boolean;
}

const RESCUE_HEARTS = [
  { id: 'h1', left: '24%', catchAtMs: 1150, size: 32 },
  { id: 'h2', left: '50%', catchAtMs: 1750, size: 36 },
  { id: 'h3', left: '74%', catchAtMs: 2300, size: 34 },
] as const;

const CONFETTI_PIECES = [
  { id: 'c1', left: '10%', delay: '0s', color: '#FACC15', rot: '18deg' },
  { id: 'c2', left: '18%', delay: '0.12s', color: '#F43F5E', rot: '-25deg' },
  { id: 'c3', left: '27%', delay: '0.24s', color: '#34D399', rot: '40deg' },
  { id: 'c4', left: '36%', delay: '0.08s', color: '#38BDF8', rot: '-15deg' },
  { id: 'c5', left: '46%', delay: '0.18s', color: '#FBBF24', rot: '30deg' },
  { id: 'c6', left: '55%', delay: '0.05s', color: '#FB7185', rot: '-35deg' },
  { id: 'c7', left: '64%', delay: '0.28s', color: '#4ADE80', rot: '22deg' },
  { id: 'c8', left: '73%', delay: '0.14s', color: '#FDE047', rot: '-28deg' },
  { id: 'c9', left: '82%', delay: '0.20s', color: '#A7F3D0', rot: '50deg' },
  { id: 'c10', left: '90%', delay: '0.10s', color: '#FCA5A5', rot: '-42deg' },
  { id: 'c11', left: '31%', delay: '0.32s', color: '#FFFFFF', rot: '12deg' },
  { id: 'c12', left: '68%', delay: '0.36s', color: '#F97316', rot: '-22deg' },
] as const;

function resolveRimauState(
  adId: HouseTestAdCreative['id'],
  elapsedMs: number,
): { pose: RimauCartoonPose; expression: RimauCartoonExpression } {
  if (adId === 'heart-rescue') {
    if (elapsedMs < 1100) return { pose: 'sprint', expression: 'focused' };
    if (elapsedMs < 2600) return { pose: 'jump-catch', expression: 'excited' };
    return { pose: 'celebrate', expression: 'celebrating' };
  }
  if (adId === 'discover-malaysia') {
    if (elapsedMs < 3500) return { pose: 'travel-jog', expression: 'happy' };
    return { pose: 'celebrate', expression: 'celebrating' };
  }
  if (adId === 'speak-with-confidence') {
    if (elapsedMs < 1650) return { pose: 'shy', expression: 'nervous' };
    if (elapsedMs < 3150) return { pose: 'speaking', expression: 'proud' };
    return { pose: 'confident', expression: 'celebrating' };
  }
  // streak-celebration
  if (elapsedMs < 1450) return { pose: 'crouch', expression: 'focused' };
  if (elapsedMs < 3150) return { pose: 'leap-cheer', expression: 'excited' };
  return { pose: 'celebrate', expression: 'celebrating' };
}

export function HouseAdStage({
  creative,
  beat,
  elapsedMs,
  progressPct,
  rewardHearts,
  reducedMotion,
  muted,
}: HouseAdStageProps) {
  const { pose, expression } = resolveRimauState(creative.id, elapsedMs);
  const [voStart, voEnd] = creative.voiceOverWindowMs;
  const isNarrating = elapsedMs >= voStart && elapsedMs <= voEnd;
  const headline = beat === 3 ? creative.finalMessage : creative.beatCaptions[beat - 1];

  return (
    <div
      className={`house-ad-scene house-ad-scene--${creative.id} house-ad-beat-${beat}`}
      data-house-ad-id={creative.id}
      data-house-ad-beat={beat}
      data-rimau-pose={pose}
      data-rimau-expression={expression}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* =========================================================
          AD 1: HEART RESCUE — Rimau sprints, leaps to catch hearts, celebrates
         ========================================================= */}
      {creative.id === 'heart-rescue' && (
        <div className="house-ad-visual house-ad-visual--rescue" aria-hidden="true">
          <div className="house-ad-camera house-ad-camera--rescue">
            {/* Far Parallax Sky + Drifting Clouds */}
            <div className="house-ad-sky-glow" />
            <div className="house-ad-parallax-clouds">
              <span className="house-ad-cloud house-ad-cloud--1" />
              <span className="house-ad-cloud house-ad-cloud--2" />
              <span className="house-ad-cloud house-ad-cloud--3" />
            </div>

            {/* Mid Parallax Malaysian Emerald Hills */}
            <svg className="house-ad-hills-far" viewBox="0 0 800 180" preserveAspectRatio="none">
              <path d="M0 110 Q140 30 280 95 T560 80 T800 105 L800 180 L0 180 Z" fill="rgba(16, 185, 129, 0.38)" />
            </svg>
            <svg className="house-ad-hills-near" viewBox="0 0 800 160" preserveAspectRatio="none">
              <path d="M0 90 Q180 42 360 88 T720 72 L800 92 L800 160 L0 160 Z" fill="rgba(6, 95, 70, 0.72)" />
              <path d="M0 124 Q200 104 420 122 T800 116 L800 160 L0 160 Z" fill="rgba(4, 60, 46, 0.9)" />
            </svg>

            {/* Energy Restoration HUD */}
            <div className="house-ad-energy-meter">
              <div className="house-ad-energy-hearts">
                {RESCUE_HEARTS.map((h, idx) => {
                  const caught = elapsedMs >= h.catchAtMs;
                  return (
                    <Heart
                      key={h.id}
                      size={22}
                      fill={caught ? '#FB7185' : 'rgba(255,255,255,0.18)'}
                      color={caught ? '#FFF1F2' : 'rgba(255,255,255,0.45)'}
                      className={caught ? 'house-ad-meter-heart--lit' : ''}
                      data-heart-idx={idx}
                    />
                  );
                })}
              </div>
              <div className="house-ad-energy-track">
                <div
                  className="house-ad-energy-fill"
                  style={{ width: `${Math.min(100, Math.max(10, progressPct))}%` }}
                />
              </div>
            </div>

            {/* Falling Hearts + Catch Burst Rings */}
            <div className="house-ad-hearts-lane">
              {RESCUE_HEARTS.map((h, idx) => {
                const caught = elapsedMs >= h.catchAtMs;
                return (
                  <div
                    key={h.id}
                    className={`house-ad-drop-heart house-ad-drop-heart--${idx + 1} ${
                      caught ? 'is-caught' : ''
                    }`}
                    style={{ left: h.left }}
                  >
                    <Heart size={h.size} fill="#FB7185" color="#FFF1F2" strokeWidth={2.2} />
                    {caught && <span className="house-ad-catch-burst">+1</span>}
                  </div>
                );
              })}
            </div>

            {/* Articulated Cartoon Rimau Sprinting → Catching → Celebrating */}
            <div className="house-ad-actor-track house-ad-actor-track--rescue">
              {elapsedMs < 1300 && (
                <div className="house-ad-dust-puffs">
                  <span className="house-ad-dust house-ad-dust--1" />
                  <span className="house-ad-dust house-ad-dust--2" />
                </div>
              )}
              <ArticulatedRimau pose={pose} expression={expression} />
              {elapsedMs >= 2600 && (
                <span className="house-ad-caught-badge">+{rewardHearts} ♥</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          AD 2: DISCOVER MALAYSIA — Smooth Parallax Camera Across 3 Worlds
         ========================================================= */}
      {creative.id === 'discover-malaysia' && (
        <div className="house-ad-visual house-ad-visual--malaysia" aria-hidden="true">
          <div className="house-ad-sun-orb" />

          {/* Multi-layer Parallax Panorama Viewport */}
          <div className="house-ad-panorama-viewport">
            <div className="house-ad-panorama-track">
              {/* Scene A: Kuala Lumpur Skyline */}
              <div className="house-ad-landmark-panel house-ad-landmark-panel--kl">
                <svg viewBox="0 0 360 220" className="house-ad-landmark-svg">
                  <ellipse cx="64" cy="44" rx="34" ry="12" fill="rgba(255,255,255,0.22)" />
                  <ellipse cx="290" cy="38" rx="40" ry="13" fill="rgba(255,255,255,0.18)" />
                  <g fill="#FEF3C7" opacity="0.94">
                    <rect x="134" y="60" width="24" height="130" rx="3" />
                    <rect x="192" y="60" width="24" height="130" rx="3" />
                    <polygon points="138,60 146,20 154,60" />
                    <polygon points="196,60 204,20 212,60" />
                    <rect x="158" y="102" width="34" height="8" rx="2" fill="#FBBF24" />
                  </g>
                  <g fill="#FDE68A" opacity="0.86">
                    <rect x="262" y="92" width="8" height="98" />
                    <ellipse cx="266" cy="88" rx="16" ry="8" />
                    <rect x="265" y="58" width="2" height="24" />
                  </g>
                  <rect x="44" y="132" width="36" height="58" rx="3" fill="rgba(254,243,199,0.42)" />
                  <rect x="86" y="118" width="32" height="72" rx="3" fill="rgba(254,243,199,0.48)" />
                  <rect x="292" y="128" width="34" height="62" rx="3" fill="rgba(254,243,199,0.44)" />
                  {/* Elevated LRT / Monorail Track */}
                  <rect x="0" y="162" width="360" height="5" fill="rgba(255,255,255,0.35)" />
                  <rect className="house-ad-monorail" x="20" y="151" width="68" height="11" rx="5" fill="#34D399" />
                </svg>
                <span className="house-ad-landmark-pill">Kuala Lumpur</span>
              </div>

              {/* Scene B: Mamak & Pasar Malam */}
              <div className="house-ad-landmark-panel house-ad-landmark-panel--mamak">
                <svg viewBox="0 0 360 220" className="house-ad-landmark-svg">
                  <path d="M24 44 Q180 74 336 44" stroke="#FDE047" strokeWidth="2.5" fill="none" />
                  <circle className="house-ad-lantern" cx="88" cy="57" r="10" fill="#FB7185" />
                  <circle className="house-ad-lantern" cx="180" cy="64" r="11" fill="#FACC15" />
                  <circle className="house-ad-lantern" cx="272" cy="57" r="10" fill="#FB7185" />
                  <polygon points="62,102 298,102 280,76 80,76" fill="#EF4444" />
                  <rect x="74" y="102" width="212" height="12" fill="#FACC15" />
                  <rect x="86" y="114" width="10" height="76" fill="#FEF3C7" />
                  <rect x="264" y="114" width="10" height="76" fill="#FEF3C7" />
                  <rect x="76" y="148" width="208" height="42" rx="6" fill="#92400E" />
                  {/* Steaming Teh Tarik & Nasi Lemak */}
                  <rect x="132" y="124" width="22" height="24" rx="4" fill="#F59E0B" />
                  <path className="house-ad-steam" d="M136 116 Q140 108 144 116 M146 116 Q150 108 154 116" stroke="#FFFBEB" strokeWidth="2.2" fill="none" />
                  <ellipse cx="212" cy="142" rx="26" ry="9" fill="#ECFDF5" />
                  <polygon points="196,140 212,118 228,140" fill="#FEF9C3" />
                </svg>
                <span className="house-ad-landmark-pill">Mamak &amp; Pasar Malam</span>
              </div>

              {/* Scene C: Tropical Malaysian Landscape & Kampung */}
              <div className="house-ad-landmark-panel house-ad-landmark-panel--tropics">
                <svg viewBox="0 0 360 220" className="house-ad-landmark-svg">
                  <path d="M0 190 Q90 96 190 164 T360 132 L360 220 L0 220 Z" fill="rgba(16, 185, 129, 0.58)" />
                  <path d="M0 200 Q140 128 260 176 T360 164 L360 220 L0 220 Z" fill="rgba(6, 95, 70, 0.82)" />
                  {/* Traditional Kampung Stilt House */}
                  <g transform="translate(152 106)">
                    <polygon points="0,34 32,8 64,34" fill="#B45309" />
                    <rect x="10" y="34" width="44" height="28" fill="#FEF3C7" />
                    <rect x="26" y="42" width="12" height="20" fill="#78350F" />
                    <rect x="14" y="62" width="4" height="14" fill="#78350F" />
                    <rect x="46" y="62" width="4" height="14" fill="#78350F" />
                  </g>
                  {/* Swaying Palms */}
                  <g className="house-ad-palm">
                    <path d="M72 194 Q68 134 86 84" stroke="#92400E" strokeWidth="7" strokeLinecap="round" fill="none" />
                    <path d="M86 84 Q54 74 40 94 M86 84 Q66 56 96 50 M86 84 Q116 66 132 88" stroke="#34D399" strokeWidth="6" strokeLinecap="round" fill="none" />
                  </g>
                  <g className="house-ad-palm house-ad-palm--r">
                    <path d="M292 194 Q298 134 278 90" stroke="#92400E" strokeWidth="7" strokeLinecap="round" fill="none" />
                    <path d="M278 90 Q246 76 236 98 M278 90 Q268 60 296 56 M278 90 Q310 74 322 96" stroke="#34D399" strokeWidth="6" strokeLinecap="round" fill="none" />
                  </g>
                </svg>
                <span className="house-ad-landmark-pill">Tropical Malaysia</span>
              </div>
            </div>
          </div>

          {/* Foreground Parallax Road + Articulated Explorer Rimau */}
          <div className="house-ad-actor-track house-ad-actor-track--travel">
            <ArticulatedRimau pose={pose} expression={expression} withBackpack />
          </div>
          <div className="house-ad-road-strip">
            <div className="house-ad-road-dashes" />
          </div>
        </div>
      )}

      {/* =========================================================
          AD 3: SPEAK WITH CONFIDENCE — Nervous → Clear → Confident Malay
         ========================================================= */}
      {creative.id === 'speak-with-confidence' && (
        <div
          className={`house-ad-visual house-ad-visual--speak ${
            elapsedMs >= 1650 ? 'is-confident' : ''
          }`}
          aria-hidden="true"
        >
          <div className="house-ad-confidence-aura" />
          <div className="house-ad-soundwave house-ad-soundwave--1" />
          <div className="house-ad-soundwave house-ad-soundwave--2" />
          <div className="house-ad-soundwave house-ad-soundwave--3" />

          <div className="house-ad-bubbles-stage">
            <div className={`house-ad-speech-bubble house-ad-bubble--1 ${elapsedMs >= 550 ? 'is-shown' : ''}`}>
              <span>Apa khabar…?</span>
            </div>
            <div className={`house-ad-speech-bubble house-ad-bubble--2 ${elapsedMs >= 1750 ? 'is-shown' : ''}`}>
              <span>Terima kasih!</span>
            </div>
            <div className={`house-ad-speech-bubble house-ad-bubble--3 ${elapsedMs >= 2900 ? 'is-shown' : ''}`}>
              <Sparkles size={15} />
              <span>Jom makan!</span>
            </div>
          </div>

          <div className="house-ad-actor-track house-ad-actor-track--speak">
            <ArticulatedRimau pose={pose} expression={expression} />
            <span className="house-ad-mic-pill">
              <Mic size={16} />
              <span>{beat === 1 ? 'Nervous…' : beat === 2 ? 'Bagus!' : 'Confident!'}</span>
            </span>
          </div>
        </div>
      )}

      {/* =========================================================
          AD 4: STREAK CELEBRATION — Anticipation Crouch → Flame Surge → Confetti Leap
         ========================================================= */}
      {creative.id === 'streak-celebration' && (
        <div className="house-ad-visual house-ad-visual--streak" aria-hidden="true">
          <div className="house-ad-sunburst" />

          {/* Confetti bursts on beat 3 */}
          <div className={`house-ad-confetti-layer ${elapsedMs >= 2950 ? 'is-bursting' : ''}`}>
            {CONFETTI_PIECES.map((c) => (
              <span
                key={c.id}
                className="house-ad-confetti-piece"
                style={{
                  left: c.left,
                  animationDelay: c.delay,
                  backgroundColor: c.color,
                  transform: `rotate(${c.rot})`,
                }}
              />
            ))}
          </div>

          {/* Growing Streak Flame & Twinkling Stars */}
          <div className={`house-ad-streak-emblem house-ad-streak-emblem--beat-${beat}`}>
            <Star size={22} fill="#FDE047" color="#FEF9C3" className="house-ad-twinkle house-ad-twinkle--l" />
            <div className="house-ad-flame-orb">
              <Flame size={44} fill="#FACC15" color="#FFFBEB" strokeWidth={1.8} />
              <span className="house-ad-streak-num">{beat === 1 ? '5' : beat === 2 ? '6' : '7'}</span>
            </div>
            <Star size={22} fill="#FDE047" color="#FEF9C3" className="house-ad-twinkle house-ad-twinkle--r" />
          </div>

          <div className="house-ad-actor-track house-ad-actor-track--streak">
            <ArticulatedRimau pose={pose} expression={expression} />
          </div>
        </div>
      )}

      {/* SYNCHRONIZED TYPOGRAPHY & CLOSED CAPTIONS (Full understanding even with sound muted) */}
      <div className="house-ad-copy-block">
        <p className="house-ad-eyebrow">{creative.title}</p>
        <h2 className="house-ad-headline" key={headline}>
          {headline}
        </h2>
        <div
          className={`house-ad-caption-pill ${isNarrating ? 'is-active' : ''}`}
          aria-live="polite"
          data-testid="house-ad-caption"
        >
          <Volume2 size={14} aria-hidden="true" />
          <span>
            {isNarrating
              ? `“${creative.voiceOverCaption}”`
              : muted
                ? `Captions: “${creative.voiceOverCaption}”`
                : `“${creative.beatCaptions[beat - 1]}”`}
          </span>
        </div>
      </div>
    </div>
  );
}
