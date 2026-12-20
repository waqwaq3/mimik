import { assetUrl } from '@mimik/core/env';
import type { MascotPose } from '../lib/mascot-shapes';

interface MascotIconProps {
  size?: number;
  pose?: MascotPose;
  tone?: 'brand' | 'muted';
}

export function MascotIcon({ size = 22, tone = 'brand' }: MascotIconProps) {
  return (
    <img
      src={assetUrl('/icon128.png')}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={`block shrink-0 ${tone === 'muted' ? 'opacity-55 grayscale' : ''}`}
    />
  );
}
