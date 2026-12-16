import { RIMAU_LOGO_DATA_URI } from '../assets/rimauInline';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Lightweight, inlined Rimau brand mark (96x96 WebP ~2KB data URI) for 0ms first paint,
 * zero network round trips, zero layout shift, and full proxy/offline compatibility.
 */
export function BrandLogo({ size = 34, className = 'brand-avatar' }: BrandLogoProps) {
  return (
    <img
      src={RIMAU_LOGO_DATA_URI}
      alt=""
      className={className}
      width={size}
      height={size}
      loading="eager"
      decoding="sync"
      style={{ width: size, height: size, aspectRatio: '1 / 1', flexShrink: 0 }}
    />
  );
}
