import type { AvatarId } from '../storage/types';
import { AVATAR_OPTIONS } from './avatarOptions';

export function LearnerAvatar({
  avatarId = 'rimau-classic',
  size = 44,
}: {
  avatarId?: AvatarId;
  size?: number;
}) {
  const opt = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];
  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        background: opt.bg,
        border: `2.5px solid ${opt.ring}`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: `${Math.round(size * 0.48)}px`,
        flexShrink: 0,
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
      }}
    >
      {opt.symbol}
    </span>
  );
}
