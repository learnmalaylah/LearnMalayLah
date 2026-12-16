import rimauLogoJpg from '../assets/rimau-logo.jpg';
import rimauLogoWebp from '../assets/rimau-logo.webp';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Lightweight, eagerly-loaded Rimau brand mark (96x96 WebP ~2KB, inlined in production builds
 * for instant first paint and zero layout shift).
 */
export function BrandLogo({ size = 36, className = 'brand-avatar' }: BrandLogoProps) {
  return (
    <picture style={{ display: 'inline-flex', flexShrink: 0, width: size, height: size }}>
      <source srcSet={rimauLogoWebp} type="image/webp" />
      <img
        src={rimauLogoJpg}
        alt=""
        className={className}
        width={size}
        height={size}
        loading="eager"
        decoding="sync"
        fetchPriority="high"
        style={{ width: size, height: size, aspectRatio: '1 / 1' }}
      />
    </picture>
  );
}
