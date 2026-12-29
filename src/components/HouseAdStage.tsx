import { Flame, Heart, Mic, Sparkles, Star } from 'lucide-react';
import { RIMAU_MASCOT_LG_DATA_URI } from '../assets/rimauInline';
import type { HouseTestAdCreative } from './houseTestAds';

interface HouseAdStageProps {
  creative: HouseTestAdCreative;
  beat: 1 | 2 | 3;
  progressPct: number;
  rewardHearts: number;
  reducedMotion: boolean;
}

const FALLING_HEARTS = [
  { id: 'h1', left: '14%', delay: '0s', size: 28 },
  { id: 'h2', left: '32%', delay: '0.35s', size: 34 },
  { id: 'h3', left: '52%', delay: '0.15s', size: 30 },
  { id: 'h4', left: '70%', delay: '0.55s', size: 36 },
  { id: 'h5', left: '84%', delay: '0.25s', size: 26 },
] as const;

const CONFETTI_PIECES = [
  { id: 'c1', left: '8%', delay: '0s', color: '#FACC15', rot: '18deg' },
  { id: 'c2', left: '18%', delay: '0.2s', color: '#F43F5E', rot: '-25deg' },
  { id: 'c3', left: '29%', delay: '0.45s', color: '#34D399', rot: '40deg' },
  { id: 'c4', left: '41%', delay: '0.1s', color: '#38BDF8', rot: '-15deg' },
  { id: 'c5', left: '53%', delay: '0.35s', color: '#FBBF24', rot: '30deg' },
  { id: 'c6', left: '64%', delay: '0.15s', color: '#FB7185', rot: '-35deg' },
  { id: 'c7', left: '76%', delay: '0.5s', color: '#4ADE80', rot: '22deg' },
  { id: 'c8', left: '88%', delay: '0.25s', color: '#FDE047', rot: '-28deg' },
  { id: 'c9', left: '24%', delay: '0.65s', color: '#A7F3D0', rot: '50deg' },
  { id: 'c10', left: '72%', delay: '0.7s', color: '#FCA5A5', rot: '-42deg' },
] as const;

export function HouseAdStage({
  creative,
  beat,
  progressPct,
  rewardHearts,
  reducedMotion,
}: HouseAdStageProps) {
  const headline = beat === 3 ? creative.finalMessage : creative.beatCaptions[beat - 1];

  return (
    <div
      className={`house-ad-scene house-ad-scene--${creative.id} house-ad-beat-${beat}`}
      data-house-ad-id={creative.id}
      data-house-ad-beat={beat}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* SCENE 1: HEART RESCUE */}
      {creative.id === 'heart-rescue' && (
        <div className="house-ad-visual" aria-hidden="true">
          <div className="house-ad-sky-glow" />
          <div className="house-ad-hearts-rain">
            {FALLING_HEARTS.map((h) => (
              <span
                key={h.id}
                className="house-ad-falling-heart"
                style={{ left: h.left, animationDelay: h.delay }}
              >
                <Heart size={h.size} fill="#FB7185" color="#FFF1F2" strokeWidth={2} />
              </span>
            ))}
          </div>

          <div className="house-ad-energy-meter">
            <div className="house-ad-energy-hearts">
              {Array.from({ length: Math.max(3, rewardHearts) }).map((_, idx) => {
                const lit = progressPct >= Math.round(((idx + 1) / Math.max(3, rewardHearts)) * 78);
                return (
                  <Heart
                    key={idx}
                    size={22}
                    fill={lit ? '#FB7185' : 'rgba(255,255,255,0.18)'}
                    color={lit ? '#FFF1F2' : 'rgba(255,255,255,0.45)'}
                    className={lit ? 'house-ad-meter-heart--lit' : ''}
                  />
                );
              })}
            </div>
            <div className="house-ad-energy-track">
              <div
                className="house-ad-energy-fill"
                style={{ width: `${Math.min(100, Math.max(12, progressPct))}%` }}
              />
            </div>
          </div>

          <div className="house-ad-rimau-actor house-ad-rimau--rescue">
            <div className="house-ad-aura-ring" />
            <img
              src={RIMAU_MASCOT_LG_DATA_URI}
              alt=""
              className="house-ad-rimau-img"
              decoding="sync"
            />
            <span className="house-ad-caught-badge">+{rewardHearts} ♥</span>
          </div>

          <svg className="house-ad-meadow" viewBox="0 0 600 120" preserveAspectRatio="none">
            <path d="M0 62 Q150 18 300 58 T600 44 L600 120 L0 120 Z" fill="rgba(16, 185, 129, 0.35)" />
            <path d="M0 84 Q180 48 360 80 T600 68 L600 120 L0 120 Z" fill="rgba(6, 95, 70, 0.65)" />
          </svg>
        </div>
      )}

      {/* SCENE 2: DISCOVER MALAYSIA (3-LANDMARK PANORAMA) */}
      {creative.id === 'discover-malaysia' && (
        <div className="house-ad-visual" aria-hidden="true">
          <div className="house-ad-sun-orb" />

          <div className="house-ad-panorama-viewport">
            <div className="house-ad-panorama-track">
              {/* Panel A: Kuala Lumpur Skyline */}
              <div className="house-ad-landmark-panel">
                <svg viewBox="0 0 360 220" className="house-ad-landmark-svg">
                  {/* Soft tropical clouds */}
                  <ellipse cx="64" cy="48" rx="34" ry="12" fill="rgba(255,255,255,0.2)" />
                  <ellipse cx="290" cy="42" rx="40" ry="13" fill="rgba(255,255,255,0.18)" />
                  {/* Twin Towers silhouette */}
                  <g fill="#FEF3C7" opacity="0.92">
                    <rect x="134" y="64" width="24" height="126" rx="3" />
                    <rect x="192" y="64" width="24" height="126" rx="3" />
                    <polygon points="138,64 146,24 154,64" />
                    <polygon points="196,64 204,24 212,64" />
                    {/* Skybridge */}
                    <rect x="158" y="106" width="34" height="8" rx="2" fill="#FBBF24" />
                  </g>
                  {/* KL Tower */}
                  <g fill="#FDE68A" opacity="0.82">
                    <rect x="262" y="96" width="8" height="94" />
                    <ellipse cx="266" cy="92" rx="16" ry="8" />
                    <rect x="265" y="62" width="2" height="24" />
                  </g>
                  {/* City base */}
                  <rect x="44" y="138" width="36" height="52" rx="3" fill="rgba(254,243,199,0.38)" />
                  <rect x="86" y="122" width="32" height="68" rx="3" fill="rgba(254,243,199,0.45)" />
                  <rect x="292" y="132" width="34" height="58" rx="3" fill="rgba(254,243,199,0.4)" />
                </svg>
                <span className="house-ad-landmark-pill">Kuala Lumpur</span>
              </div>

              {/* Panel B: Local Food Stalls (Mamak / Pasar Malam) */}
              <div className="house-ad-landmark-panel">
                <svg viewBox="0 0 360 220" className="house-ad-landmark-svg">
                  {/* Hanging lantern string */}
                  <path d="M24 44 Q180 74 336 44" stroke="#FDE047" strokeWidth="2.5" fill="none" />
                  <circle cx="88" cy="57" r="10" fill="#FB7185" />
                  <circle cx="180" cy="64" r="11" fill="#FACC15" />
                  <circle cx="272" cy="57" r="10" fill="#FB7185" />
                  {/* Food stall roof */}
                  <polygon points="62,102 298,102 280,76 80,76" fill="#EF4444" />
                  <rect x="74" y="102" width="212" height="12" fill="#FACC15" />
                  {/* Stall pillars & counter */}
                  <rect x="86" y="114" width="10" height="76" fill="#FEF3C7" />
                  <rect x="264" y="114" width="10" height="76" fill="#FEF3C7" />
                  <rect x="76" y="148" width="208" height="42" rx="6" fill="#92400E" />
                  {/* Teh Tarik & Nasi Lemak icons */}
                  <rect x="132" y="124" width="22" height="24" rx="4" fill="#F59E0B" />
                  <path d="M136 116 Q140 110 144 116 M146 116 Q150 110 154 116" stroke="#FFFBEB" strokeWidth="2" fill="none" />
                  <ellipse cx="212" cy="142" rx="26" ry="9" fill="#ECFDF5" />
                  <polygon points="196,140 212,118 228,140" fill="#FEF9C3" />
                </svg>
                <span className="house-ad-landmark-pill">Pasar Malam &amp; Mamak</span>
              </div>

              {/* Panel C: Tropical Malaysian Landscape */}
              <div className="house-ad-landmark-panel">
                <svg viewBox="0 0 360 220" className="house-ad-landmark-svg">
                  {/* Tropical hills */}
                  <path d="M0 190 Q90 96 190 164 T360 132 L360 220 L0 220 Z" fill="rgba(16, 185, 129, 0.55)" />
                  <path d="M0 200 Q140 128 260 176 T360 164 L360 220 L0 220 Z" fill="rgba(6, 95, 70, 0.78)" />
                  {/* Coconut Palm Left */}
                  <path d="M78 190 Q72 132 88 86" stroke="#92400E" strokeWidth="7" strokeLinecap="round" fill="none" />
                  <path d="M88 86 Q56 76 42 96 M88 86 Q68 58 98 52 M88 86 Q118 68 134 90" stroke="#34D399" strokeWidth="6" strokeLinecap="round" fill="none" />
                  {/* Coconut Palm Right */}
                  <path d="M286 190 Q294 134 274 92" stroke="#92400E" strokeWidth="7" strokeLinecap="round" fill="none" />
                  <path d="M274 92 Q242 78 232 100 M274 92 Q264 62 292 58 M274 92 Q306 76 318 98" stroke="#34D399" strokeWidth="6" strokeLinecap="round" fill="none" />
                  {/* Bunga Raya (Hibiscus) Accent */}
                  <g transform="translate(180 108)">
                    <circle cx="0" cy="-12" r="10" fill="#F43F5E" />
                    <circle cx="11" cy="-3" r="10" fill="#F43F5E" />
                    <circle cx="7" cy="10" r="10" fill="#F43F5E" />
                    <circle cx="-7" cy="10" r="10" fill="#F43F5E" />
                    <circle cx="-11" cy="-3" r="10" fill="#F43F5E" />
                    <circle cx="0" cy="0" r="5" fill="#FACC15" />
                  </g>
                </svg>
                <span className="house-ad-landmark-pill">Tropical Malaysia</span>
              </div>
            </div>
          </div>

          <div className="house-ad-rimau-actor house-ad-rimau--travel">
            <img
              src={RIMAU_MASCOT_LG_DATA_URI}
              alt=""
              className="house-ad-rimau-img"
              decoding="sync"
            />
          </div>
          <div className="house-ad-road-strip" />
        </div>
      )}

      {/* SCENE 3: SPEAK WITH CONFIDENCE */}
      {creative.id === 'speak-with-confidence' && (
        <div className="house-ad-visual" aria-hidden="true">
          <div className="house-ad-soundwave house-ad-soundwave--1" />
          <div className="house-ad-soundwave house-ad-soundwave--2" />
          <div className="house-ad-soundwave house-ad-soundwave--3" />

          <div className="house-ad-bubbles-stage">
            <div className="house-ad-speech-bubble house-ad-bubble--1">
              <span>Apa khabar…?</span>
            </div>
            <div className="house-ad-speech-bubble house-ad-bubble--2">
              <span>Terima kasih!</span>
            </div>
            <div className="house-ad-speech-bubble house-ad-bubble--3">
              <Sparkles size={15} />
              <span>Jom makan!</span>
            </div>
          </div>

          <div className="house-ad-rimau-actor house-ad-rimau--speak">
            <img
              src={RIMAU_MASCOT_LG_DATA_URI}
              alt=""
              className="house-ad-rimau-img"
              decoding="sync"
            />
            <span className="house-ad-mic-pill">
              <Mic size={16} />
              <span>{beat === 1 ? 'Listening…' : beat === 2 ? 'Bagus!' : 'Terbaik!'}</span>
            </span>
          </div>
        </div>
      )}

      {/* SCENE 4: STREAK CELEBRATION */}
      {creative.id === 'streak-celebration' && (
        <div className="house-ad-visual" aria-hidden="true">
          <div className="house-ad-confetti-layer">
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

          <div className="house-ad-streak-emblem">
            <Star size={20} fill="#FDE047" color="#FEF9C3" className="house-ad-twinkle house-ad-twinkle--l" />
            <div className="house-ad-flame-orb">
              <Flame size={42} fill="#FACC15" color="#FFFBEB" strokeWidth={1.8} />
              <span className="house-ad-streak-num">{beat === 1 ? '5' : beat === 2 ? '6' : '7'}</span>
            </div>
            <Star size={20} fill="#FDE047" color="#FEF9C3" className="house-ad-twinkle house-ad-twinkle--r" />
          </div>

          <div className="house-ad-rimau-actor house-ad-rimau--streak">
            <div className="house-ad-aura-ring house-ad-aura-ring--gold" />
            <img
              src={RIMAU_MASCOT_LG_DATA_URI}
              alt=""
              className="house-ad-rimau-img"
              decoding="sync"
            />
          </div>
        </div>
      )}

      {/* MINIMAL BOLD TYPOGRAPHY FOOTER */}
      <div className="house-ad-copy-block">
        <p className="house-ad-eyebrow">{creative.title}</p>
        <h2 className="house-ad-headline" key={headline}>
          {headline}
        </h2>
      </div>
    </div>
  );
}
