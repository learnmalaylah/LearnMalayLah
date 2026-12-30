import { getIllustrationAsset } from '../curriculum/illustrations';

interface VocabIllustrationProps {
  illustrationId: string;
  size?: number;
  className?: string;
  /** When true, marks the graphic decorative so screen readers do not leak graded answers */
  decorative?: boolean;
  /** Optional neutral accessible description that does not expose the target-language answer */
  accessibleLabel?: string;
}

/**
 * Lightweight, original Malaysian-palette vector illustration renderer.
 * Automatically scales crisply on mobile Retina screens with 0 KB external network fetches,
 * and can seamlessly render future Colab-generated WebP assets when status === 'ai-generated'.
 */
export function VocabIllustration({
  illustrationId,
  size = 56,
  className = '',
  decorative = false,
  accessibleLabel,
}: VocabIllustrationProps) {
  const asset = getIllustrationAsset(illustrationId);
  const bg = asset?.bgTint ?? '#E8F5EE';
  const accent = asset?.accentColor ?? '#0F6B4F';
  const alt = decorative ? '' : (accessibleLabel ?? asset?.altText ?? illustrationId);

  if (asset?.status === 'ai-generated') {
    return (
      <img
        src={asset.targetAssetPath}
        alt={alt}
        aria-hidden={decorative ? 'true' : undefined}
        width={size}
        height={size}
        loading="lazy"
        className={className}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '14px',
          objectFit: 'cover',
          background: bg,
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={decorative ? undefined : alt}
      className={className}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '14px',
        flexShrink: 0,
        display: 'block',
      }}
    >
      <rect width="64" height="64" rx="14" fill={bg} />
      {renderIllustrationGlyph(illustrationId, accent)}
    </svg>
  );
}

function renderIllustrationGlyph(id: string, accent: string) {
  switch (id) {
    case 'nasi-lemak':
      return (
        <g>
          <ellipse cx="32" cy="40" rx="22" ry="13" fill="#15803D" />
          <ellipse cx="32" cy="39" rx="18" ry="10" fill="#22C55E" opacity="0.45" />
          <path d="M20 40 C22 25, 42 25, 44 40 Z" fill="#FFFDF7" stroke="#E5E7EB" strokeWidth="1.5" />
          <circle cx="40" cy="39" r="5" fill="#DC2626" />
          <ellipse cx="22" cy="41" rx="5" ry="3.5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
          <circle cx="22" cy="41" r="2" fill="#F59E0B" />
          <circle cx="31" cy="45" r="3" fill="#16A34A" />
          <circle cx="37" cy="45" r="3" fill="#16A34A" />
        </g>
      );
    case 'roti-canai':
      return (
        <g>
          <ellipse cx="28" cy="39" rx="18" ry="11" fill="#F5C26B" stroke="#C77D1A" strokeWidth="2" />
          <path d="M16 38 Q28 31 40 38" fill="none" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 43 Q29 37 38 42" fill="none" stroke="#B45309" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="48" cy="28" rx="9" ry="6" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="1.5" />
          <ellipse cx="48" cy="28" rx="6.5" ry="4" fill="#D97706" />
        </g>
      );
    case 'teh-tarik':
      return (
        <g>
          <path d="M21 20 H43 L40 50 H24 Z" fill="#C97B3A" stroke="#78350F" strokeWidth="2" strokeLinejoin="round" />
          <path d="M21 20 C21 15, 29 14, 32 16 C36 14, 43 15, 43 20 Z" fill="#FFFBEB" />
          <path d="M43 25 C50 25, 50 38, 42 38" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="28" cy="18" r="2" fill="#FDE68A" />
          <circle cx="35" cy="17.5" r="1.6" fill="#FDE68A" />
        </g>
      );
    case 'kopi-o':
      return (
        <g>
          <ellipse cx="32" cy="49" rx="19" ry="4.5" fill="#D6D3D1" />
          <path d="M19 25 H43 V39 C43 45, 38 48, 31 48 C24 48, 19 45, 19 39 Z" fill="#FFFFFF" stroke="#0F6B4F" strokeWidth="2" />
          <ellipse cx="31" cy="25" rx="11" ry="3" fill="#451A03" />
          <path d="M43 29 C49 29, 49 39, 43 39" fill="none" stroke="#0F6B4F" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M27 18 Q25 14 28 11 M34 18 Q32 14 35 11" fill="none" stroke="#A8A29E" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'water-glass':
      return (
        <g>
          <path d="M21 16 H43 L39 50 H25 Z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" strokeLinejoin="round" />
          <path d="M22.5 27 H41.5 L38.5 49 H25.5 Z" fill="#38BDF8" opacity="0.72" />
          <path d="M27 33 C27 29, 32 23, 32 23 C32 23, 37 29, 37 33 C37 36, 34.8 38, 32 38 C29.2 38, 27 36, 27 33 Z" fill="#0284C7" opacity="0.55" />
        </g>
      );
    case 'chicken-dish':
      return (
        <g>
          <ellipse cx="32" cy="44" rx="20" ry="7" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
          <path d="M18 37 C18 27, 34 24, 41 31 C45 35, 42 42, 34 43 C25 44, 18 42, 18 37 Z" fill="#D97706" stroke="#92400E" strokeWidth="2" />
          <path d="M41 34 L50 38" stroke="#FFFBEB" strokeWidth="5" strokeLinecap="round" />
          <circle cx="51" cy="37" r="2.6" fill="#FFFBEB" />
          <circle cx="50" cy="40" r="2.6" fill="#FFFBEB" />
        </g>
      );
    case 'fruit-mango':
      return (
        <g>
          <path d="M23 44 C17 34, 24 18, 39 18 C47 18, 48 31, 41 42 C36 49, 27 50, 23 44 Z" fill="#FBBF24" stroke="#D97706" strokeWidth="2" />
          <path d="M36 17 C39 11, 46 11, 47 16 C43 18, 39 19, 36 17 Z" fill="#16A34A" />
          <ellipse cx="31" cy="29" rx="3" ry="6" transform="rotate(-18 31 29)" fill="#FEF3C7" opacity="0.7" />
        </g>
      );
    case 'mamak-stall':
      return (
        <g>
          <rect x="14" y="28" width="36" height="22" rx="3" fill="#FFFDF7" stroke="#0F6B4F" strokeWidth="2" />
          <path d="M11 28 L16 17 H48 L53 28 Z" fill="#0F6B4F" />
          <path d="M19 17 L17 28 M27 17 L27 28 M37 17 L37 28 M45 17 L47 28" stroke="#F3B53F" strokeWidth="2.4" />
          <rect x="20" y="34" width="12" height="10" rx="2" fill="#FDE68A" />
          <rect x="36" y="34" width="9" height="16" rx="1.5" fill="#15803D" />
        </g>
      );
    case 'malayan-cat':
      return (
        <g>
          <path d="M20 26 L18 14 L28 21 Z M44 26 L46 14 L36 21 Z" fill="#EA8C2D" stroke="#9A3412" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="32" cy="33" r="14" fill="#F59E0B" stroke="#9A3412" strokeWidth="2" />
          <circle cx="27" cy="31" r="2.2" fill="#1F2937" />
          <circle cx="37" cy="31" r="2.2" fill="#1F2937" />
          <path d="M30 35 L32 37 L34 35" fill="#FB7185" />
          <path d="M28 39 Q32 42 36 39" fill="none" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M15 34 H22 M15 38 H22 M42 34 H49 M42 38 H49" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case 'fish-ikan':
      return (
        <g>
          <path d="M14 32 L24 22 V42 Z" fill="#0891B2" />
          <ellipse cx="36" cy="32" rx="15" ry="10" fill="#06B6D4" stroke="#0E7490" strokeWidth="2" />
          <circle cx="43" cy="30" r="2.2" fill="#0F172A" />
          <path d="M33 23 C36 27, 36 37, 33 41" fill="none" stroke="#FDE68A" strokeWidth="2" />
        </g>
      );
    case 'bird-burung':
      return (
        <g>
          <path d="M14 48 L50 42" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="31" cy="33" rx="12" ry="9" fill="#16A34A" />
          <circle cx="40" cy="25" r="7" fill="#22C55E" />
          <path d="M46 24 L52 26 L46 28 Z" fill="#F59E0B" />
          <circle cx="42" cy="24" r="1.5" fill="#111827" />
          <path d="M20 33 L13 38 L22 39 Z" fill="#15803D" />
        </g>
      );
    case 'house-rumah':
      return (
        <g>
          <path d="M12 31 L32 14 L52 31 Z" fill="#C2410C" stroke="#7C2D12" strokeWidth="2" strokeLinejoin="round" />
          <rect x="18" y="31" width="28" height="20" rx="2" fill="#FFFDF7" stroke="#0F6B4F" strokeWidth="2" />
          <rect x="28" y="38" width="8" height="13" rx="1.5" fill="#0F6B4F" />
          <rect x="21" y="35" width="5" height="5" rx="1" fill="#FDE68A" />
          <rect x="38" y="35" width="5" height="5" rx="1" fill="#FDE68A" />
        </g>
      );
    case 'key-kunci':
      return (
        <g>
          <circle cx="24" cy="32" r="9" fill="none" stroke="#D97706" strokeWidth="4" />
          <path d="M33 32 H51 M45 32 V39 M50 32 V37" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'phone-telefon':
      return (
        <g>
          <rect x="20" y="12" width="24" height="40" rx="5" fill="#1F2937" />
          <rect x="23" y="16" width="18" height="30" rx="2" fill="#F0FDF4" />
          <rect x="26" y="22" width="12" height="7" rx="3" fill="#0F6B4F" />
          <rect x="26" y="32" width="9" height="5" rx="2.5" fill="#F3B53F" />
          <circle cx="32" cy="49" r="1.5" fill="#9CA3AF" />
        </g>
      );
    case 'book-buku':
      return (
        <g>
          <rect x="17" y="14" width="30" height="36" rx="4" fill="#0F6B4F" stroke="#064E3B" strokeWidth="2" />
          <rect x="21" y="18" width="22" height="28" rx="2" fill="#FFFDF7" />
          <path d="M25 24 H39 M25 30 H39 M25 36 H34" stroke="#0F6B4F" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M38 14 V24 L41 21 L44 24 V14 Z" fill="#F3B53F" />
        </g>
      );
    case 'clock-jam':
      return (
        <g>
          <circle cx="32" cy="32" r="18" fill="#FFFFFF" stroke="#0F6B4F" strokeWidth="3" />
          <path d="M32 32 V21 M32 32 L40 36" stroke="#1F2937" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="32" r="2.5" fill="#F3B53F" />
        </g>
      );
    case 'car-kereta':
      return (
        <g>
          <path d="M13 38 L18 26 H43 L50 38 Z" fill="#0F6B4F" />
          <rect x="11" y="34" width="42" height="11" rx="4" fill="#15803D" />
          <rect x="21" y="28" width="10" height="6" rx="1.5" fill="#DCFCE7" />
          <rect x="33" y="28" width="9" height="6" rx="1.5" fill="#DCFCE7" />
          <circle cx="21" cy="46" r="5" fill="#1F2937" />
          <circle cx="21" cy="46" r="2" fill="#E5E7EB" />
          <circle cx="43" cy="46" r="5" fill="#1F2937" />
          <circle cx="43" cy="46" r="2" fill="#E5E7EB" />
        </g>
      );
    case 'bus-bas':
      return (
        <g>
          <rect x="12" y="18" width="40" height="26" rx="5" fill="#1D4ED8" />
          <rect x="16" y="22" width="10" height="9" rx="1.5" fill="#DBEAFE" />
          <rect x="28" y="22" width="10" height="9" rx="1.5" fill="#DBEAFE" />
          <rect x="40" y="22" width="8" height="9" rx="1.5" fill="#DBEAFE" />
          <rect x="12" y="34" width="40" height="4" fill="#F3B53F" />
          <circle cx="22" cy="46" r="4.5" fill="#1F2937" />
          <circle cx="43" cy="46" r="4.5" fill="#1F2937" />
        </g>
      );
    case 'train-lrt':
      return (
        <g>
          <path d="M10 47 H54" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
          <path d="M14 23 H44 C49 23, 52 29, 52 38 V43 H14 Z" fill="#0F6B4F" />
          <rect x="18" y="27" width="9" height="7" rx="1.5" fill="#E0F2FE" />
          <rect x="29" y="27" width="9" height="7" rx="1.5" fill="#E0F2FE" />
          <path d="M40 27 H46 L49 34 H40 Z" fill="#FEF3C7" />
          <rect x="14" y="37" width="38" height="3" fill="#F3B53F" />
        </g>
      );
    case 'airplane-kapal':
      return (
        <g>
          <path d="M15 41 L49 21 L44 33 L29 39 L24 48 L21 40 Z" fill="#0284C7" stroke="#0369A1" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M27 32 L20 22 L26 21 L35 28 Z" fill="#38BDF8" />
        </g>
      );
    case 'ticket-tiket':
      return (
        <g>
          <rect x="13" y="21" width="38" height="22" rx="4" fill="#F3B53F" stroke="#B45309" strokeWidth="2" />
          <path d="M38 21 V43" stroke="#B45309" strokeWidth="2" strokeDasharray="3 3" />
          <path d="M19 29 H33 M19 35 H29" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'compass-map':
      return (
        <g>
          <path d="M14 20 L26 16 L38 20 L50 16 V44 L38 48 L26 44 L14 48 Z" fill="#FFFDF7" stroke="#0F6B4F" strokeWidth="2" strokeLinejoin="round" />
          <path d="M26 16 V44 M38 20 V48" stroke="#A7F3D0" strokeWidth="2" />
          <circle cx="32" cy="29" r="5" fill="#0F6B4F" />
          <circle cx="32" cy="29" r="2" fill="#F3B53F" />
        </g>
      );
    case 'shirt-baju':
      return (
        <g>
          <path d="M22 16 L13 24 L18 30 L22 27 V48 H42 V27 L46 30 L51 24 L42 16 L36 20 H28 Z" fill="#0F6B4F" stroke="#064E3B" strokeWidth="2" strokeLinejoin="round" />
          <path d="M22 42 H42" stroke="#F3B53F" strokeWidth="3" />
        </g>
      );
    case 'shoes-kasut':
      return (
        <g>
          <path d="M14 40 C14 31, 22 26, 28 26 L35 34 H48 C51 34, 52 38, 52 42 H14 Z" fill="#EA580C" stroke="#9A3412" strokeWidth="2" strokeLinejoin="round" />
          <rect x="13" y="42" width="40" height="4" rx="2" fill="#FFFDF7" stroke="#9A3412" strokeWidth="1.5" />
          <path d="M27 31 L31 33 M24 34 L28 36" stroke="#FFFBEB" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'bag-beg':
      return (
        <g>
          <path d="M24 23 C24 15, 40 15, 40 23" fill="none" stroke="#92400E" strokeWidth="3" />
          <rect x="16" y="23" width="32" height="26" rx="5" fill="#D97706" stroke="#92400E" strokeWidth="2" />
          <rect x="26" y="30" width="12" height="6" rx="2" fill="#FEF3C7" />
        </g>
      );
    case 'family-keluarga':
      return (
        <g>
          <circle cx="22" cy="23" r="6" fill="#0F6B4F" />
          <path d="M14 46 C14 35, 30 35, 30 46 Z" fill="#15803D" />
          <circle cx="42" cy="23" r="6" fill="#D97706" />
          <path d="M34 46 C34 35, 50 35, 50 46 Z" fill="#F59E0B" />
          <circle cx="32" cy="31" r="4.5" fill="#1E293B" />
          <path d="M26 48 C26 40, 38 40, 38 48 Z" fill="#0F6B4F" />
        </g>
      );
    case 'mother-ibu':
      return (
        <g>
          <path d="M18 32 C18 16, 46 16, 46 32 V48 H18 Z" fill="#0F6B4F" />
          <circle cx="32" cy="29" r="9.5" fill="#FDE4C8" />
          <circle cx="29" cy="28" r="1.4" fill="#1F2937" />
          <circle cx="35" cy="28" r="1.4" fill="#1F2937" />
          <path d="M29 33 Q32 36 35 33" fill="none" stroke="#9A3412" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'father-ayah':
      return (
        <g>
          <circle cx="32" cy="25" r="9.5" fill="#FDE4C8" />
          <path d="M23 22 C24 14, 40 14, 41 22 Z" fill="#1F2937" />
          <path d="M17 48 C17 37, 47 37, 47 48 Z" fill="#1E40AF" />
          <circle cx="29" cy="25" r="1.4" fill="#1F2937" />
          <circle cx="35" cy="25" r="1.4" fill="#1F2937" />
          <path d="M29 30 Q32 32.5 35 30" fill="none" stroke="#9A3412" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'friends-kawan':
      return (
        <g>
          <circle cx="23" cy="25" r="7" fill="#0F6B4F" />
          <path d="M14 48 C14 37, 32 37, 32 48 Z" fill="#22C55E" />
          <circle cx="41" cy="25" r="7" fill="#D97706" />
          <path d="M32 48 C32 37, 50 37, 50 48 Z" fill="#F3B53F" />
        </g>
      );
    case 'greeting-wave':
      return (
        <g>
          <path d="M25 46 C20 42, 20 32, 24 23 C26 19, 30 20, 29 25 L31 18 C33 15, 37 16, 36 22 L39 20 C42 18, 45 21, 43 27 L41 37 C39 45, 31 50, 25 46 Z" fill="#F3B53F" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 19 Q19 15 23 16 M46 17 Q50 20 49 25" fill="none" stroke="#0F6B4F" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'ringgit-note':
      return (
        <g>
          <rect x="12" y="21" width="40" height="24" rx="4" fill="#0F6B4F" stroke="#064E3B" strokeWidth="2" />
          <rect x="16" y="25" width="32" height="16" rx="2" fill="#D1FAE5" />
          <text x="32" y="37" textAnchor="middle" fontSize="13" fontWeight="800" fill="#065F46" fontFamily="system-ui, sans-serif">
            RM
          </text>
        </g>
      );
    case 'price-tag':
      return (
        <g>
          <path d="M18 28 L33 15 H48 V30 L33 45 Z" fill="#F3B53F" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="42" cy="22" r="2.5" fill="#FFFDF7" />
          <text x="32" y="34" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#78350F" fontFamily="system-ui, sans-serif">
            RM
          </text>
        </g>
      );
    case 'numbers-123':
      return (
        <g>
          <rect x="11" y="24" width="14" height="18" rx="4" fill="#0F6B4F" />
          <rect x="25" y="18" width="14" height="18" rx="4" fill="#F3B53F" />
          <rect x="39" y="24" width="14" height="18" rx="4" fill="#15803D" />
          <text x="18" y="37" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFFFFF" fontFamily="system-ui, sans-serif">1</text>
          <text x="32" y="31" textAnchor="middle" fontSize="12" fontWeight="800" fill="#241902" fontFamily="system-ui, sans-serif">2</text>
          <text x="46" y="37" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFFFFF" fontFamily="system-ui, sans-serif">3</text>
        </g>
      );
    case 'sun-morning':
      return (
        <g>
          <circle cx="32" cy="30" r="11" fill="#F59E0B" />
          <path d="M32 13 V16 M32 44 V47 M15 30 H18 M46 30 H49 M20 18 L22 20 M42 40 L44 42 M44 18 L42 20 M22 40 L20 42" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M10 47 Q24 38 38 45 T54 45 V52 H10 Z" fill="#16A34A" />
        </g>
      );
    case 'moon-night':
      return (
        <g>
          <circle cx="32" cy="32" r="20" fill="#1E293B" />
          <path d="M35 20 C26 21, 22 30, 27 38 C31 44, 40 45, 44 40 C36 41, 31 35, 32 27 C32.5 24, 33.8 21.5, 35 20 Z" fill="#FDE047" />
          <circle cx="42" cy="24" r="2" fill="#FEF08A" />
          <circle cx="22" cy="24" r="1.4" fill="#FEF08A" />
        </g>
      );
    case 'shopping-bag':
      return (
        <g>
          <path d="M24 23 C24 16, 40 16, 40 23" fill="none" stroke="#9F1239" strokeWidth="2.8" />
          <path d="M17 23 H47 L44 49 H20 Z" fill="#E11D48" stroke="#9F1239" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="26" cy="30" r="2" fill="#FFE4E6" />
          <circle cx="38" cy="30" r="2" fill="#FFE4E6" />
        </g>
      );
    case 'speech-bubble':
      return (
        <g>
          <rect x="13" y="16" width="26" height="19" rx="7" fill="#0F6B4F" />
          <path d="M19 35 L15 41 L24 35 Z" fill="#0F6B4F" />
          <rect x="26" y="28" width="25" height="17" rx="7" fill="#F3B53F" stroke="#FFFDF7" strokeWidth="2" />
          <path d="M44 45 L49 50 L40 45 Z" fill="#F3B53F" />
        </g>
      );
    case 'question-mark':
      return (
        <g>
          <circle cx="32" cy="32" r="18" fill="#F3B53F" stroke="#B45309" strokeWidth="2" />
          <text x="32" y="40" textAnchor="middle" fontSize="24" fontWeight="800" fill="#241902" fontFamily="system-ui, sans-serif">
            ?
          </text>
        </g>
      );
    case 'restroom-sign':
      return (
        <g>
          <rect x="14" y="16" width="36" height="32" rx="7" fill="#0369A1" />
          <text x="32" y="38" textAnchor="middle" fontSize="15" fontWeight="800" fill="#FFFFFF" fontFamily="system-ui, sans-serif">
            WC
          </text>
        </g>
      );
    case 'mee-goreng':
      return (
        <g>
          <ellipse cx="32" cy="41" rx="22" ry="11" fill="#FDE68A" stroke="#D97706" strokeWidth="2" />
          <path d="M18 39 Q26 30 34 39 T48 38" fill="none" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
          <path d="M20 43 Q30 35 42 43" fill="none" stroke="#EA580C" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="44" cy="34" r="5" fill="#16A34A" />
        </g>
      );
    case 'air-kelapa':
      return (
        <g>
          <circle cx="32" cy="38" r="16" fill="#15803D" />
          <ellipse cx="32" cy="27" rx="11" ry="4.5" fill="#FEFCE8" />
          <line x1="34" y1="27" x2="43" y2="11" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );
    case 'satay':
      return (
        <g>
          <line x1="16" y1="48" x2="46" y2="18" stroke="#92400E" strokeWidth="2.5" />
          <line x1="22" y1="52" x2="50" y2="24" stroke="#92400E" strokeWidth="2.5" />
          <circle cx="28" cy="36" r="4.5" fill="#B45309" />
          <circle cx="36" cy="28" r="4.5" fill="#D97706" />
          <circle cx="34" cy="40" r="4.5" fill="#B45309" />
          <circle cx="42" cy="32" r="4.5" fill="#D97706" />
        </g>
      );
    case 'syiling-sen':
      return (
        <g>
          <circle cx="27" cy="36" r="13" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
          <circle cx="39" cy="28" r="11" fill="#FDE047" stroke="#B45309" strokeWidth="2" />
          <text x="39" y="32" textAnchor="middle" fontSize="10" fontWeight="800" fill="#78350F">sen</text>
        </g>
      );
    case 'meja-kerusi':
      return (
        <g>
          <rect x="14" y="28" width="36" height="6" rx="3" fill="#92400E" />
          <rect x="18" y="34" width="4" height="18" fill="#78350F" />
          <rect x="42" y="34" width="4" height="18" fill="#78350F" />
          <rect x="26" y="18" width="12" height="10" rx="2" fill="#D97706" opacity="0.85" />
        </g>
      );
    case 'kunci-rumah':
      return (
        <g>
          <circle cx="22" cy="32" r="9" fill="none" stroke="#B45309" strokeWidth="4" />
          <rect x="30" y="30" width="22" height="4.5" rx="2" fill="#B45309" />
          <rect x="42" y="34" width="3.5" height="6" fill="#B45309" />
          <rect x="48" y="34" width="3.5" height="5" fill="#B45309" />
        </g>
      );
    case 'ibu-bapa':
      return (
        <g>
          <circle cx="23" cy="25" r="7.5" fill="#FDBA74" />
          <path d="M13 48 C14 36, 32 36, 33 48 Z" fill="#BE185D" />
          <circle cx="41" cy="25" r="7.5" fill="#FDBA74" />
          <path d="M31 48 C32 36, 50 36, 51 48 Z" fill="#0F6B4F" />
        </g>
      );
    case 'adik-beradik':
      return (
        <g>
          <circle cx="23" cy="27" r="6.5" fill="#FDBA74" />
          <path d="M15 48 C16 38, 30 38, 31 48 Z" fill="#0E7490" />
          <circle cx="41" cy="29" r="6" fill="#FDBA74" />
          <path d="M34 48 C35 39, 47 39, 48 48 Z" fill="#F59E0B" />
        </g>
      );
    case 'bas-awam':
      return (
        <g>
          <rect x="11" y="22" width="42" height="22" rx="6" fill="#0F6B4F" />
          <rect x="16" y="26" width="12" height="8" rx="2" fill="#E0F2FE" />
          <rect x="32" y="26" width="16" height="8" rx="2" fill="#E0F2FE" />
          <circle cx="20" cy="46" r="4.5" fill="#1F2937" />
          <circle cx="44" cy="46" r="4.5" fill="#1F2937" />
        </g>
      );
    case 'kereta-my':
      return (
        <g>
          <path d="M12 40 L17 28 L45 28 L52 40 Z" fill="#DC2626" />
          <rect x="10" y="36" width="44" height="9" rx="4" fill="#DC2626" />
          <rect x="20" y="30" width="22" height="6" rx="2" fill="#E0F2FE" />
          <circle cx="20" cy="46" r="4.5" fill="#1F2937" />
          <circle cx="44" cy="46" r="4.5" fill="#1F2937" />
        </g>
      );
    case 'baju-kurung':
      return (
        <g>
          <path d="M22 16 L12 24 L17 31 L22 27 L22 49 L42 49 L42 27 L47 31 L52 24 L42 16 L36 20 L28 20 Z" fill="#047857" />
          <circle cx="32" cy="34" r="3" fill="#FDE047" />
        </g>
      );
    case 'hujan-payung':
      return (
        <g>
          <path d="M14 34 C16 18, 48 18, 50 34 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <path d="M32 34 L32 47 C32 51, 26 51, 26 47" fill="none" stroke="#1E3A8A" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="18" cy="15" r="2" fill="#2563EB" />
          <circle cx="46" cy="15" r="2" fill="#2563EB" />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="32" cy="32" r="16" fill={accent} opacity="0.2" />
          <circle cx="32" cy="32" r="9" fill={accent} />
        </g>
      );
  }
}
